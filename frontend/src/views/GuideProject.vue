<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-vue-next'
import MarkdownIt from 'markdown-it'
import { computed, onMounted, ref, shallowRef, watch, watchPostEffect } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import GuideIcon from '@/components/GuideIcon.vue'
import { paintGuideDial } from '@/components/guide/paintGuideDial'
import { fetchGuideDetail, fetchGuideList } from '@/composables/usePublicGuides'
import { ApiError } from '@/types/api'
import type { GuidePublicDetail, GuidePublicListItem } from '@/types/guide'

const props = defineProps<{ slug?: string }>()
const route = useRoute()
const slug = computed(() => props.slug ?? (typeof route.params.slug === 'string' ? route.params.slug : ''))
const project = shallowRef<GuidePublicDetail>()
const entries = shallowRef<GuidePublicListItem[]>([])
const dial = ref<HTMLCanvasElement>()
const loading = ref(true)
const errorMessage = ref('')
const retry = ref(0)

const index = computed(() => entries.value.findIndex(item => item.slug === slug.value))
const guide = computed(() => project.value ?? (loading.value ? entries.value[index.value] : undefined))
const pager = computed(() => {
  const count = entries.value.length
  const pos = index.value
  if (count < 2 || pos < 0) return null
  const prev = entries.value[(pos + count - 1) % count]
  const next = entries.value[(pos + 1) % count]
  if (!prev || !next) return null
  return { prev, next, current: String(pos + 1).padStart(2, '0'), total: String(count).padStart(2, '0') }
})

// The list is only needed for paging. A failed list must not hide a working deep link.
onMounted(async () => {
  try {
    entries.value = (await fetchGuideList()).filter(item => item.status === 'PUBLISH')
  } catch {
    entries.value = []
  }
})

watch([slug, retry], async ([current], _, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  project.value = undefined
  errorMessage.value = ''
  loading.value = Boolean(current)
  if (!current) return
  try {
    const detail = await fetchGuideDetail(current)
    if (active) project.value = detail
  } catch (error) {
    if (!active || (error instanceof ApiError && error.status === 404)) return
    errorMessage.value = error instanceof ApiError ? error.message : '内容加载失败，请稍后重试。'
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })

watchPostEffect(() => {
  if (dial.value) paintGuideDial(dial.value, slug.value)
})

const md = new MarkdownIt({ html: false, linkify: true, typographer: true })
const renderedMarkdown = computed(() => {
  const item = project.value
  if (!item?.markdownContent) return ''
  // Static guides can include a generated copy of both the heading and the introduction.
  let body = item.markdownContent.replace(/\r\n?/g, '\n').trim()
  const heading = /^#\s+([^\n]+)(?:\n|$)/.exec(body)
  if (heading && heading[1]?.trim() === item.title.trim()) body = body.slice(heading[0].length).trim()
  return body && body !== item.description.trim() ? md.render(body) : ''
})

const actions = computed(() => {
  const item = project.value
  if (!item) return []
  const links = [
    { url: item.mainUrl, label: item.mainLabel || '前往链接' },
    { url: item.subUrl, label: item.subLabel || '更多链接' },
  ]
  return links.flatMap(({ url, label }) => {
    if (!url || !/^(https?:\/\/[^/]+|\/(?!\/))/i.test(url) || /[\s\\]/.test(url)) return []
    const internal = /^\/(?:(?:gallery|guide|admin)(?:[/?#]|$)|[?#]|$)/.test(url)
    return [{ label, internal, url }]
  })
})
</script>

<template>
  <section class="guide-page" :aria-busy="loading">
    <article v-if="guide" class="guide-content" aria-labelledby="guideTitle">
      <div class="guide-figure">
        <div class="guide-seal" aria-hidden="true">
          <canvas ref="dial"></canvas>
          <div id="guideIcon">
            <GuideIcon :key="guide.slug" :guide="guide" />
          </div>
          <i class="dial-star"></i>
        </div>
        <nav v-if="pager" aria-label="浏览导航详情" class="guide-steps">
          <RouterLink
            :to="{ name: 'guide-project', params: { slug: pager.prev.slug } }"
            :title="'上一条 · ' + pager.prev.title"
            :aria-label="'上一条 · ' + pager.prev.title"
          >
            <ArrowLeft :size="24" :stroke-width="1.1" aria-hidden="true" />
          </RouterLink>
          <span class="guide-index">
            <strong>{{ pager.current }}</strong>
            <span> / </span>{{ pager.total }}
          </span>
          <RouterLink
            :to="{ name: 'guide-project', params: { slug: pager.next.slug } }"
            :title="'下一条 · ' + pager.next.title"
            :aria-label="'下一条 · ' + pager.next.title"
          >
            <ArrowRight :size="24" :stroke-width="1.1" aria-hidden="true" />
          </RouterLink>
        </nav>
      </div>

      <div :key="guide.slug" class="guide-info">
        <div class="guide-kicker" :class="{ 'no-subtitle': !guide.subtitle }">
          <i aria-hidden="true"></i>
          <span v-if="guide.subtitle">{{ guide.subtitle }}</span>
        </div>
        <h1 id="guideTitle" aria-live="polite">{{ guide.title }}</h1>
        <p v-if="guide.description" class="guide-desc">{{ guide.description }}</p>
        <div v-if="actions.length" class="guide-actions">
          <template v-for="(action, i) in actions" :key="i">
            <RouterLink v-if="action.internal" :to="action.url">
              <span>{{ action.label }}</span>
              <ArrowRight :size="19" :stroke-width="1.6" aria-hidden="true" />
            </RouterLink>
            <a v-else :href="action.url" target="_blank" rel="noopener noreferrer">
              <span>{{ action.label }}</span>
              <ArrowUpRight :size="19" :stroke-width="1.6" aria-hidden="true" />
            </a>
          </template>
        </div>
        <p v-if="loading" role="status" class="pending">正在读取内容…</p>
        <div v-else-if="renderedMarkdown" class="guide-copy" v-html="renderedMarkdown"></div>
      </div>
    </article>

    <p v-else-if="loading" role="status">正在读取内容…</p>
    <article v-else class="guide-notice" role="status">
      <h1>{{ errorMessage ? '加载失败' : '未找到这条导航' }}</h1>
      <p>{{ errorMessage || '这条导航可能已撤下，或链接有误。' }}</p>
      <div class="guide-actions">
        <button v-if="errorMessage" type="button" @click="retry++">重试</button>
        <RouterLink to="/">返回星环</RouterLink>
      </div>
    </article>
  </section>
</template>

<style scoped>
.guide-page {
  --spark: polygon(50% 0,59% 33%,67% 41%,100% 50%,67% 59%,59% 67%,50% 100%,41% 67%,33% 59%,0 50%,33% 41%,41% 33%);
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: center;
  min-height: calc(100svh - var(--header) - 42px - env(safe-area-inset-bottom));
  padding: clamp(38px, 6.6svh, 100px) clamp(44px, 7vw, 180px) clamp(28px, 4svh, 70px);
  color: #e0eafa;
  background-color: #060e1d;
}

.guide-page::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(ellipse 53% 86% at 29% 50%, #142f51bb, transparent 79%),
    radial-gradient(ellipse at 98% 120%, #192e49a8, transparent 55%),
    linear-gradient(115deg, #09172d, #060d1e 61%, #060d19);
}

.guide-content {
  width: min(100%, 1240px);
  display: grid;
  grid-template-columns: minmax(0, 43fr) minmax(0, 52fr);
  gap: 5%;
  align-items: start;
  overflow-wrap: anywhere;
}

.guide-figure {
  position: sticky;
  top: calc(var(--header) + 3.8svh);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.guide-seal {
  position: relative;
  width: min(100%, 64svh);
  aspect-ratio: 1;
  pointer-events: none;
}

.guide-seal canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

#guideIcon {
  position: absolute;
  margin: auto;
  inset: 0;
  width: 36%;
  height: 36%;
  color: #fff2cf;
  filter: drop-shadow(0 0 13px #ffe2a545);
}

#guideIcon :deep(img),
#guideIcon :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

#guideIcon :deep(svg) {
  stroke-width: .79;
  overflow: visible;
}

#guideIcon:has(img) { filter: drop-shadow(0 5px 16px #010b21a6); }

.dial-star {
  position: absolute;
  width: 4.8%;
  aspect-ratio: 1;
  top: 70.55%;
  left: 61.32%;
  clip-path: var(--spark);
  background: #fff1ce;
}

.guide-steps {
  width: min(100%, 256px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: -3%;
}

.guide-steps a {
  width: 48px;
  height: 44px;
  display: grid;
  place-items: center;
  color: #c1d4ed;
  transition: transform .3s, color .3s;
}

.guide-steps a:hover { color: var(--gold); }
.guide-steps a:first-child:hover { transform: translateX(-4px); }
.guide-steps a:last-child:hover { transform: translateX(4px); }

.guide-index {
  font: italic 17px/1 Georgia, serif;
  font-variant-numeric: tabular-nums;
  letter-spacing: .08em;
  color: #a1b5d3;
}

.guide-index strong { font-weight: 400; font-size: 24px; color: #ffe3ad; }
.guide-index span { font-size: 16px; color: #728db2; margin-inline: 5px; }

.guide-info {
  min-width: 0;
  max-width: 42em;
  align-self: center;
  padding: 20px 0;
}

.guide-kicker {
  display: flex;
  align-items: center;
  gap: 15px;
  color: #efd19a;
  font-size: 14px;
  letter-spacing: .165em;
  line-height: 1.8;
  margin-bottom: 17px;
}

.guide-kicker i {
  display: block;
  position: relative;
  flex: none;
  width: 54px;
  height: 1px;
  margin-left: 6px;
  background: linear-gradient(90deg, #ffe3a2, #f1cf9060);
}

.guide-kicker i::before {
  content: '';
  position: absolute;
  left: -7px;
  top: -7px;
  width: 15px;
  height: 15px;
  background: #ffe3a6;
  clip-path: var(--spark);
}

#guideTitle {
  font: 600 clamp(42px, 4vw, 64px)/1.23 var(--song);
  letter-spacing: .07em;
  color: #fff6e4;
  text-wrap: balance;
}

.guide-desc {
  margin-top: 17px;
  font: 400 clamp(17px, 1.32vw, 21px)/1.85 var(--song);
  color: #c7d8ef;
  letter-spacing: .04em;
}

.guide-actions {
  margin-top: 30px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 28px;
}

.guide-actions :is(a, button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  min-width: 0;
  max-width: 100%;
  border-bottom: 1px solid #d2e2fa42;
  color: #c3d6ef;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: .075em;
  overflow-wrap: anywhere;
  gap: 14px;
  cursor: pointer;
  transition: color .22s, background .22s, transform .22s;
}

.guide-actions svg { flex: none; transition: transform .3s; }
.guide-actions a:hover svg { transform: translateX(2px); }
.guide-actions a[target]:hover svg { transform: translate(2px, -2px); }
.guide-actions a:hover { color: #fff8e7; }

.guide-actions :first-child:is(a, button) {
  color: #102034;
  padding: 11px 25px;
  border: 0;
  border-radius: 2px;
  background: linear-gradient(105deg, #f3d69d, #fff0c9 52%, #f3d59a);
  box-shadow: 0 0 0 2px #101d30, 0 0 0 3px #e6c68c80, 0 6px 25px #050e2080;
}

.guide-actions :first-child:is(a, button):hover {
  background: #fff0c6;
  transform: translateY(-2px);
}

.guide-page :is(a, button):focus-visible { outline: 2px solid #fff0c8; outline-offset: 6px; }
.guide-notice { text-align: center; }
.guide-notice h1 { font: 600 32px/1.45 var(--song); color: var(--ivory); }
.guide-notice .guide-actions { justify-content: center; }
.guide-notice p, .pending { margin-top: 20px; color: var(--sub); }

/* Markdown elements are inserted by markdown-it, outside the component scope. */
.guide-copy {
  position: relative;
  margin-top: 40px;
  padding: 30px 0 2px;
  line-height: 1.95;
  font-size: 16px;
  color: #bbcee6;
  letter-spacing: .025em;
}

.guide-copy::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 1px;
  background: linear-gradient(90deg, #ebd3a76b, #86b9eb24 85%, transparent);
}

.guide-copy::after {
  content: '';
  position: absolute;
  left: 1px;
  top: -3px;
  transform: rotate(45deg);
  width: 7px;
  height: 7px;
  background: #12223d;
  border: 1px solid #ffe2a7;
}

.guide-copy :deep(:is(h1, h2, h3, h4, h5, h6)) {
  font: 600 21px/1.56 var(--song);
  color: #f5ecd9;
  letter-spacing: .055em;
  margin: 1.26em 0 .46em;
  text-wrap: pretty;
}

.guide-copy :deep(h1) { font-size: 26px; }
.guide-copy :deep(:is(h3, h4, h5, h6)) { font-size: 18px; }
.guide-copy :deep(p) { margin: 0 0 .95em; text-wrap: pretty; }
.guide-copy :deep(a) { color: #efd29d; text-decoration: underline; text-underline-offset: 4px; }
.guide-copy :deep(a:hover) { color: white; }
.guide-copy :deep(img) { display: block; max-width: 100%; height: auto; margin: 20px auto; }
.guide-copy :deep(:is(ul, ol)) { padding-left: 1.4em; margin: 1em 0; }
.guide-copy :deep(ul) { list-style: disc; }
.guide-copy :deep(ol) { list-style: decimal; }
.guide-copy :deep(li::marker) { color: #e6ca91; }

.guide-copy :deep(blockquote) {
  margin: 1.3em 0;
  padding: .6em 1.25em;
  border-left: 2px solid #ffdd9780;
  background: #88bef70c;
}

.guide-copy :deep(blockquote p:last-child) { margin: 0; }

.guide-copy :deep(code) {
  font: .9em/1.7 ui-monospace, Menlo, monospace;
  color: #c6e6ff;
  background: #83bfff14;
  padding: 2px 5px;
  border-radius: 3px;
}

.guide-copy :deep(pre code) { padding: 0; background: none; }
.guide-copy :deep(:is(pre, table)) {
  display: block;
  overflow: auto;
  max-width: 100%;
  font-size: 15px;
  margin: 1.4em 0;
}

.guide-copy :deep(pre) {
  padding: 16px 20px;
  background: #030b19c7;
  border: 1px solid #98bce62e;
  border-radius: 5px;
}

.guide-copy :deep(table) { border-collapse: collapse; white-space: nowrap; }
.guide-copy :deep(:is(th, td)) { padding: .6em 1.1em; border: 1px solid #b4cbed30; }
.guide-copy :deep(th) { color: #efe7d4; background: #7399cf14; }
.guide-copy :deep(hr) { margin: 2em 0; border: 0; border-bottom: 1px solid var(--line); }
.guide-copy > :deep(:first-child) { margin-top: 0; }
.guide-copy > :deep(:last-child) { margin-bottom: 0; }

@media (max-width: 820px) {
  .guide-page { padding: 6px max(6vw, 21px) 32px; }
  .guide-page::before {
    background: radial-gradient(ellipse 95% 53% at 50% 21%, #15365d, transparent 83%), #070f20;
  }
  .guide-content { grid-template-columns: minmax(0, 1fr); justify-items: center; gap: clamp(18px, 4vh, 38px); }
  .guide-figure { position: relative; top: auto; width: 100%; }
  .guide-seal { width: min(84vw, 40svh, 346px); }
  #guideIcon { width: 39%; height: 39%; }
  .guide-steps { width: min(83%, 238px); margin-top: -16px; }
  .guide-index { font-size: 15px; }
  .guide-index strong { font-size: 21px; }
  .guide-info { padding: 0; width: 100%; align-self: start; }
  .guide-kicker, .guide-actions { justify-content: center; }
  .guide-kicker { font-size: 12px; letter-spacing: .12em; text-align: center; gap: 10px; margin: 0 0 10px; }
  .guide-kicker i { width: 24px; margin: 0; }
  .guide-kicker i::before { left: -3px; top: -5px; width: 11px; height: 11px; }
  .guide-kicker::after {
    content: '';
    width: 24px;
    height: 1px;
    flex: none;
    background: linear-gradient(90deg, #f1cf9055, #ffe3a2);
  }
  .guide-kicker.no-subtitle { display: none; }
  #guideTitle, .guide-desc { text-align: center; }
  #guideTitle { font-size: clamp(33px, 8.9vw, 45px); }
  .guide-desc { margin-top: 12px; font-size: 17px; }
  .guide-actions { margin-top: 24px; }
  .guide-copy { margin-top: 32px; padding-top: 24px; font-size: 15.5px; }
  .guide-copy :deep(:is(h1, h2)) { font-size: 20px; }
}

@media (max-height: 520px) and (min-width: 821px) {
  .guide-figure { position: relative; top: 0; }
  .guide-seal { width: 85%; }
}

@media (prefers-reduced-motion: no-preference) {
  .guide-figure { animation: guide-in .52s cubic-bezier(.2,.76,.23,1); }
  .guide-info { animation: guide-in .42s ease-out; }
  .dial-star { animation: twinkle 4s ease-in-out infinite; }
  @keyframes guide-in {
    from { opacity: 0; transform: translateY(10px) scale(.985); }
    to { opacity: 1; transform: none; }
  }
  @keyframes twinkle {
    0%, 100% { opacity: .8; scale: .82; }
    50% { opacity: 1; scale: 1.16; }
  }
}
</style>
