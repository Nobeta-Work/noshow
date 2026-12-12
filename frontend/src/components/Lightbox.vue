<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArrowLeft, Check, ChevronLeft, ChevronRight, Info, Link2, LoaderCircle, Pause, Play, X, ZoomIn, ZoomOut,
} from 'lucide-vue-next'
import { useArtwork } from '@/components/gallery/useArtwork'
import { reveal, scrollTrack } from '@/components/gallery/track'
import type { GalleryImageListItem } from '@/types/media'

const props = defineProps<{
  images: GalleryImageListItem[]
  initialIndex: number
  origin?: DOMRect
  autoplay?: boolean
  hasMore?: boolean
  loadMore?: () => Promise<void>
  errorMessage?: string
  shareUrl?: (id: number) => string
}>()
const emit = defineEmits<{ close: []; tag: [tag: string]; change: [id: number] }>()

const viewer = ref<HTMLDialogElement>()
const film = ref<HTMLElement>()
const sheet = ref<HTMLElement>()
const showInfo = ref(!props.autoplay)
const index = ref(props.initialIndex)
watch(() => props.initialIndex, value => { index.value = value })
const image = computed(() => props.images[index.value])
const canAdvance = computed(() => props.images.length > 1 || props.hasMore)
const playing = ref(Boolean(props.autoplay && canAdvance.value))
const waiting = ref(false)
const { art, dimensions, zoomed, failed, imageStyle, gestures, onLoad, setZoom, measure } =
  useArtwork(image, pause, step)
const playLabel = computed(() => playing.value ? '暂停展映' : '开始展映')
const zoomLabel = computed(() => zoomed.value ? '还原大小' : '放大作品')
const infoLabel = computed(() => showInfo.value ? '收起作品信息' : '展开作品信息')
const pad = (n: number) => String(n).padStart(2, '0')
let timer: number | undefined
let navigation = 0

const copied = ref(false)
let copyTimer: number | undefined

async function copyLink() {
  const current = image.value
  if (!current?.shown || !props.shareUrl) return
  pause()
  const url = props.shareUrl(current.id)
  try {
    await navigator.clipboard.writeText(url)
    if (!viewer.value?.open || current.id !== image.value?.id) return
    copied.value = true
    window.clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => { copied.value = false }, 1800)
  } catch {
    if (viewer.value?.open && current.id === image.value?.id) window.prompt('复制作品链接', url)
  }
}

function pause() {
  playing.value = false
  window.clearTimeout(timer)
}

function schedule() {
  window.clearTimeout(timer)
  if (playing.value && viewer.value?.open && !document.hidden) {
    timer = window.setTimeout(() => void select(index.value + 1, false), 4700)
  }
}

function togglePlay() {
  if (playing.value) {
    pause()
  } else if (canAdvance.value) {
    setZoom(false)
    showInfo.value = false
    playing.value = true
    schedule()
  }
}

function revealThumbnail() {
  reveal(film.value, '[aria-current=true]')
}

async function select(target: number, manual = true) {
  if (manual) pause()
  const request = ++navigation
  waiting.value = false
  if (target < 0 && props.hasMore) return

  // Reaching the end of a network page is not the end of the exhibition.
  if (target >= props.images.length && props.hasMore && props.loadMore) {
    waiting.value = true
    await props.loadMore()
    await nextTick()
    if (request !== navigation || !viewer.value?.open) return
    waiting.value = false
    if (props.errorMessage || (target >= props.images.length && props.hasMore)) {
      pause()
      return
    }
  }
  if (!props.images.length) return
  index.value = (target + props.images.length) % props.images.length
  if (image.value) emit('change', image.value.id)
  setZoom(false)
  schedule()
}

function step(direction: number) {
  if (canAdvance.value) void select(index.value + direction)
}

function handleKey(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
  switch (event.key) {
    case 'ArrowLeft': step(-1); break
    case 'ArrowRight': step(1); break
    case 'i': case 'I': showInfo.value = !showInfo.value; break
    case '+': case '=': setZoom(true); break
    case '-': case '0': setZoom(false); break
    default: return
  }
  event.preventDefault()
}

function showCurrent() {
  copied.value = false
  revealThumbnail()
  if (sheet.value) sheet.value.scrollTop = 0
  if (index.value >= props.images.length - 3 && props.hasMore && !props.errorMessage) void props.loadMore?.()
}

async function animateEntry() {
  const from = props.origin
  if (!from?.width || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  await nextTick()
  const node = art.value?.querySelector('img')
  if (!node?.animate) return
  const to = node.getBoundingClientRect()
  if (!to.width || !to.height) return
  const x = from.left - to.left + (from.width - to.width) / 2
  const y = from.top - to.top + (from.height - to.height) / 2
  const scale = Math.min(.9, from.width / to.width, from.height / to.height)
  node.animate([
    { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')', opacity: .5 },
    { transform: 'none', opacity: 1 },
  ], { duration: 465, easing: 'cubic-bezier(.21,.77,.16,1)' })
}

watch(index, showCurrent, { flush: 'post' })
watch(showInfo, measure, { flush: 'post' })
onMounted(() => {
  viewer.value?.showModal()
  measure()
  void animateEntry()
  showCurrent()
  schedule()
  document.addEventListener('visibilitychange', schedule)
  window.addEventListener('resize', revealThumbnail)
})
onBeforeUnmount(() => {
  navigation++
  window.clearTimeout(copyTimer)
  pause()
  viewer.value?.close()
  document.removeEventListener('visibilitychange', schedule)
  window.removeEventListener('resize', revealThumbnail)
})
</script>

<template>
  <Teleport to="body">
    <dialog ref="viewer" class="gallery-lightbox" aria-label="作品大图" @close="emit('close')" @keydown="handleKey">
      <template v-if="image">
        <img v-if="!failed" class="glow" :src="image.downloadUrl" alt="" />
        <div class="tools">
          <button type="button" title="返回画廊 (Esc)" aria-label="返回画廊" autofocus @click="viewer?.close()">
            <ArrowLeft :size="19" /><span>返回画廊</span>
          </button>
          <div class="actions">
            <button
              v-if="shareUrl && image.shown" type="button"
              :aria-label="copied ? '链接已复制' : '复制作品链接'" :title="copied ? '链接已复制' : '复制作品链接'"
              :class="{ copied }" @click="copyLink"
            >
              <Check v-if="copied" :size="19" /><Link2 v-else :size="19" />
              <span aria-live="polite">{{ copied ? '已复制' : '复制链接' }}</span>
            </button>
            <button type="button" :disabled="!canAdvance" :aria-pressed="playing" :aria-label="playLabel" :title="playLabel" @click="togglePlay">
              <Pause v-if="playing" :size="19" /><Play v-else :size="19" />
            </button>
            <button type="button" :aria-pressed="zoomed" :disabled="failed" :aria-label="zoomLabel" :title="zoomLabel" @click="setZoom(!zoomed)">
              <ZoomOut v-if="zoomed" :size="19" /><ZoomIn v-else :size="19" />
            </button>
            <button type="button" :aria-pressed="showInfo" :aria-label="infoLabel" :title="infoLabel + ' (I)'" @click="showInfo = !showInfo">
              <Info :size="19" />
            </button>
            <button type="button" aria-label="关闭" title="关闭 (Esc)" @click="viewer?.close()"><X :size="22" /></button>
          </div>
        </div>
        <div class="content">
          <div class="space">
            <button
              v-if="canAdvance"
              type="button" class="skip prev" aria-label="上一幅" title="上一幅 (←)"
              :disabled="index === 0 && hasMore" @click="step(-1)"
            ><ChevronLeft :size="23" /></button>
            <button
              ref="art" type="button" class="art" :aria-pressed="zoomed"
              :aria-label="failed ? '重新加载图片' : zoomLabel" v-on="gestures"
            >
              <span v-if="failed" role="status">图片加载失败，点击重试</span>
              <img
                v-else :key="image.id" :src="image.downloadUrl" :alt="image.displayName"
                draggable="false" :style="imageStyle" @load="onLoad" @error="failed = true"
              />
            </button>
            <button v-if="canAdvance" type="button" class="skip next" aria-label="下一幅" title="下一幅 (→)" :disabled="waiting" @click="step(1)">
              <LoaderCircle v-if="waiting" class="animate-spin" :size="20" />
              <ChevronRight v-else :size="23" />
            </button>
            <button v-if="errorMessage" class="retry" type="button" :title="errorMessage" @click="loadMore?.()">后续作品加载失败，点击重试</button>
          </div>
          <aside v-if="showInfo" :key="image.id" ref="sheet" class="info" aria-live="polite">
            <h2>{{ image.displayName }}</h2>
            <div v-if="image.tags?.length" class="tags">
              <button v-for="item in image.tags" :key="item" type="button" :title="'浏览「' + item + '」作品'" @click="emit('tag', item)">
                #{{ item }}
              </button>
            </div>
            <span v-if="dimensions.width && dimensions.height">{{ dimensions.width }} × {{ dimensions.height }} px</span>
          </aside>
        </div>
        <div class="bottom">
          <div ref="film" class="film" role="group" aria-label="本组作品" @wheel="scrollTrack">
            <button
              v-for="(item, i) in images" :key="item.id" type="button" :title="item.displayName"
              :aria-label="item.displayName" :aria-current="i === index" @click="select(i)"
            ><img :src="item.downloadUrl" alt="" decoding="async" loading="lazy" /></button>
          </div>
          <span aria-live="polite">{{ pad(index + 1) }} / {{ pad(images.length) }}{{ hasMore ? '+' : '' }}</span>
        </div>
      </template>
    </dialog>
  </Teleport>
</template>

<style scoped>
:global(html:has(dialog.gallery-lightbox[open])) { overflow: hidden; }
.gallery-lightbox {
  inset: 0; margin: 0; width: 100%; height: 100%; height: 100dvh; max-width: none; max-height: none;
  padding: 0; border: 0; background: #030618; color: white; overflow: hidden; isolation: isolate;
}
.gallery-lightbox[open] { display: grid; grid-template-columns: minmax(0,1fr); grid-template-rows: auto minmax(0,1fr) auto; }
.gallery-lightbox::backdrop { background: #040715; }
.glow {
  position: absolute; inset: -12%; width: 124%; max-width: none; height: 124%;
  object-fit: cover; opacity: .22; filter: blur(72px) saturate(1.1); z-index: -2; pointer-events: none;
}
button { display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
button:disabled { cursor: default; opacity: .38; }
button :deep(svg) { flex: none; stroke-width: 1.65; }
.tools, .actions, .bottom, .film { display: flex; align-items: center; }
.tools {
  padding: max(10px, env(safe-area-inset-top)) var(--inset) 10px;
  justify-content: space-between; gap: 12px; min-height: 74px;
}
.tools button { min-height: 40px; min-width: 34px; gap: 9px; color: #bcc8e2; font-size: 14px; letter-spacing: .045em; }
.tools button[aria-pressed=true], .tools button.copied, .tools button:hover { color: var(--gold); }
.actions { gap: 17px; }
.content { display: flex; min-height: 0; align-items: stretch; gap: 3vw; padding: 0 var(--inset); }
.space {
  position: relative; min-height: 0; min-width: 0; flex: 1; display: flex;
  justify-content: center; align-items: center; overflow: hidden; isolation: isolate; touch-action: none; user-select: none;
}
.art {
  width: 100%; height: 100%; min-width: 0; min-height: 0; flex: none;
  cursor: zoom-in; overflow: hidden; touch-action: none; padding: 0 55px;
}
.art:focus-visible { outline-offset: -4px; }
.art:has([role=status]) { cursor: pointer; }
.art[aria-pressed=true] { cursor: grab; }
.art[aria-pressed=true]:active { cursor: grabbing; }
.art img {
  max-width: none; max-height: none; flex: none; display: block;
  pointer-events: none; object-fit: contain; border-radius: 3px; box-shadow: 0 15px 55px #0004;
  animation: reveal .39s cubic-bezier(.21,.77,.16,1);
}
@keyframes reveal { from { opacity: .1; translate: 12px 0; } to { opacity: 1; translate: 0; } }
.skip {
  z-index: 2; position: absolute; width: 43px; height: 43px; border-radius: 50%;
  background: #06091c66; box-shadow: 0 0 0 1px #b2c9ff38; top: calc(50% - 22px);
}
.skip:hover { background: #bbcfff22; }
.prev { left: 1px; }
.next { right: 1px; }
.info {
  width: clamp(230px, 20vw, 360px); flex: none; max-height: 100%; align-self: center;
  overflow: auto; padding: 20px 14px 20px 26px; overflow-wrap: anywhere;
  border-left: 1px solid #f4d59836; animation: reveal .38s ease-out;
}
.info h2 { font: 600 clamp(28px, 2.6vw, 44px)/1.43 var(--song); color: var(--ivory); letter-spacing: .05em; }
.tags { display: flex; flex-wrap: wrap; gap: 0 17px; margin: 20px 0; }
.tags button { color: #e8c994; min-height: 36px; overflow-wrap: anywhere; max-width: 100%; font-size: 14px; }
.tags button:hover { text-decoration: underline; }
.info span { color: #aebedd; letter-spacing: .08em; font-size: 12px; font-variant-numeric: tabular-nums; }
.bottom { justify-content: center; gap: 26px; padding: 23px var(--inset) max(20px, env(safe-area-inset-bottom)); }
.film {
  position: relative; min-width: 0; max-width: 78vw; gap: 10px; height: 66px;
  padding: 0 4px; overflow-x: auto; scrollbar-width: none;
}
.film::-webkit-scrollbar { display: none; }
.film button { width: 48px; height: 48px; flex: none; border-radius: 3px; opacity: .43; transition: opacity .26s; }
.film img { width: 100%; height: 100%; display: block; object-fit: cover; border-radius: inherit; }
.film button:is(:hover,[aria-current=true]) { opacity: 1; }
.film button[aria-current=true] { outline: 1px solid var(--gold); outline-offset: 3px; }
.bottom span { color: #cfdbf7; white-space: nowrap; font: 14px ui-monospace, Menlo, monospace; }
.retry {
  position: absolute; bottom: 6px; color: var(--gold); font-size: 14px;
  min-height: 44px; padding: 0 12px; background: #030618e6; border-radius: 4px;
}
@media (max-width: 900px) {
  .content { flex-direction: column; gap: 0; }
  .info { width: 100%; max-height: 23vh; padding: 15px 0 0; border: none; }
  .info h2 { font-size: 24px; display: inline; margin-right: 13px; }
  .tags { gap: 14px; display: inline-flex; margin: 0; }
  .info span { display: inline; margin-left: 12px; }
  .bottom { padding-top: 9px; gap: 15px; }
  .film { max-width: 69vw; }
  .actions { gap: 10px; }
}
@media (max-width: 620px) {
  .tools { min-height: 58px; }
  .tools span { display: none; }
  .actions { gap: 12px; }
  .skip { width: 35px; height: 35px; background: #06091c88; top: calc(50% - 18px); }
  .art { padding: 0; }
  .bottom { padding-bottom: max(12px, env(safe-area-inset-bottom)); }
  .film button { width: 40px; height: 40px; }
  .film { height: 54px; gap: 9px; }
  .bottom span { font-size: 12px; }
}
@media (max-height: 520px) and (orientation: landscape) {
  .content { flex-direction: row; gap: 16px; }
  .info { width: 27vw; max-height: 100%; }
  .tools { min-height: auto; padding: 4px var(--inset); }
  .bottom { padding: 3px var(--inset); }
  .film { height: 48px; }
  .film button { width: 33px; height: 33px; }
}
@media (prefers-reduced-motion: reduce) {
  .gallery-lightbox * { animation: none; transition: none; }
}
</style>
