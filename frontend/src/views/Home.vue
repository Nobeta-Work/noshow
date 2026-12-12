<script lang="ts">
import { defineComponent } from 'vue'

// Retain the current part of the orbit while the visitor explores the site.
let lastGuide = ''
export default defineComponent({
  beforeRouteEnter(_to, from) {
    if (from.name === 'guide-project' && typeof from.params.slug === 'string') lastGuide = from.params.slug
  },
})
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Moon, Sun } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import { getPublicGalleryImages } from '@/api/media'
import GuideIcon from '@/components/GuideIcon.vue'
import GuideDirectory from '@/components/tree/GuideDirectory.vue'
import TreeLandscape from '@/components/tree/TreeLandscape.vue'
import { nodeStyle, orbitPage } from '@/components/tree/orbit'
import { fetchGuideList } from '@/composables/usePublicGuides'
import { GUIDE_DATA_SOURCE } from '@/config/guideProjects'
import type { GuidePublicListItem } from '@/types/guide'

const smallScreen = matchMedia('(max-width: 620px)')
const compact = ref(smallScreen.matches)
const eclipse = ref(false)
const tree = ref<InstanceType<typeof TreeLandscape>>()
const skyLabel = computed(() => eclipse.value ? '切换至落日' : '切换至月蚀')
const directoryOpen = ref(false)
const guides = ref<GuidePublicListItem[]>([])
const status = ref('')
const index = ref(0)
const page = computed(() => orbitPage(index.value, guides.value.length, compact.value))
const allNodes = computed(() => guides.value.map(guide => ({ guide, target: link(guide) })))
const nodes = computed(() => allNodes.value.slice(page.value.start, page.value.start + page.value.size))
const jumps = ref<HTMLElement>()
const direction = ref('forward')
const hovered = ref('')
const cover = ref('')
let coverRequested = false
let wheelUntil = 0
let swipe: Touch | undefined
let blockTapUntil = 0

function link(guide: GuidePublicListItem) {
  const url = guide.mainUrl?.trim() ?? ''
  if (guide.status === 'REDIRECT' && /^(?:https?:\/\/|\/(?!\/))[^\s\\]*$/i.test(url)) {
    if (/^\/(?:(?:gallery|guide|admin)(?:[/?#]|$)|[?#]|$)/.test(url)) return { to: url }
    return { href: url }
  }
  return { to: '/guide/' + encodeURIComponent(guide.slug) }
}

function galleryPreview(guide: GuidePublicListItem) {
  return guide.status === 'REDIRECT' && guide.mainUrl === '/gallery' && !guide.logoUrl
}

function hover(event: PointerEvent, guide: GuidePublicListItem) {
  if (event.pointerType !== 'mouse' || hovered.value === guide.slug) return
  hovered.value = guide.slug
}

watch(() => nodes.value.some(({ guide }) => galleryPreview(guide)), visible => {
  if (visible && !coverRequested && GUIDE_DATA_SOURCE !== 'STATIC') {
    coverRequested = true
    getPublicGalleryImages(null, 1).then(data => {
      cover.value = data.items[0]?.downloadUrl ?? ''
    }).catch(() => { /* The gallery glyph is also the offline preview. */ })
  }
}, { immediate: true })
function clearHover() { hovered.value = '' }
function onPointerDown(event: PointerEvent) {
  if (event.pointerType !== 'mouse') clearHover()
}
function resize() {
  compact.value = smallScreen.matches
  clearHover()
}

function select(target: number) {
  const { size, current, count } = page.value
  if (directoryOpen.value || count < 2 || target === current) return
  clearHover()
  direction.value = target > current ? 'forward' : 'back'
  index.value = ((target + count) % count) * size
}

watch(page, async () => {
  await nextTick()
  const strip = jumps.value
  const active = strip?.querySelector<HTMLElement>('[aria-current="page"]')
  if (strip && active) strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2
})

function keydown(event: KeyboardEvent) {
  if (directoryOpen.value || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented || page.value.count < 2) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  if (!event.repeat) select(page.value.current + (event.key === 'ArrowLeft' ? -1 : 1))
}

function wheel(event: WheelEvent) {
  if (event.ctrlKey || event.metaKey || performance.now() < wheelUntil || innerHeight < 540) return
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  if (Math.abs(delta) < (event.deltaMode ? 1 : 12)) return
  wheelUntil = performance.now() + 560
  select(page.value.current + Math.sign(delta))
}

function touchStart(event: TouchEvent) {
  swipe = event.touches.length === 1 ? event.touches[0] : undefined
  blockTapUntil = 0
}
function cancelTouch() { swipe = undefined }
function touchEnd(event: TouchEvent) {
  const start = swipe
  swipe = undefined
  const end = event.changedTouches[0]
  if (!start || !end || start.identifier !== end.identifier) return
  const dx = end.clientX - start.clientX
  if (Math.abs(dx) < Math.max(42, Math.abs(end.clientY - start.clientY) * 1.45)) return
  blockTapUntil = performance.now() + 350
  select(page.value.current - Math.sign(dx))
}
function guardTap(event: MouseEvent) {
  if (event.detail && performance.now() < blockTapUntil) {
    event.preventDefault()
    event.stopPropagation()
  }
}

onMounted(async () => {
  smallScreen.addEventListener('change', resize)
  window.addEventListener('keydown', keydown)
  window.addEventListener('blur', clearHover)
  try {
    const rows = await fetchGuideList()
    guides.value = rows
    index.value = Math.max(0, rows.findIndex(g => g.slug === lastGuide))
    if (!rows.length) status.value = '尚无已发布的导航'
  } catch {
    status.value = '暂时无法载入导航'
  }
})
onUnmounted(() => {
  lastGuide = nodes.value[0]?.guide.slug ?? lastGuide
  smallScreen.removeEventListener('change', resize)
  window.removeEventListener('keydown', keydown)
  window.removeEventListener('blur', clearHover)
})
</script>

<template>
  <section
    id="homePage" aria-label="彼岸树" :data-eclipse="eclipse"
    @wheel.passive="wheel" @touchstart.passive="touchStart" @touchend.passive="touchEnd"
    @touchcancel="cancelTouch" @click.capture="guardTap"
  >
    <TreeLandscape ref="tree" @phase="eclipse = $event" @browse="directoryOpen = true" />
    <svg id="orbit" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="thread"><stop stop-color="#d7c7a2" stop-opacity=".45"/><stop offset=".27" stop-color="#f7d99d"/><stop offset=".435" stop-color="#ffeac6"/><stop offset=".5" stop-color="#ffeac6" stop-opacity="0"/><stop offset=".565" stop-color="#ffeac6"/><stop offset=".73" stop-color="#f7d99d"/><stop offset="1" stop-color="#d7c7a2" stop-opacity=".45"/></linearGradient></defs>
      <path id="bow" d="M0 599Q500 828 1000 599"/>
      <path id="ray" pathLength="1000" d="M0 599Q500 828 1000 599"/>
    </svg>
    <nav id="constellation" aria-label="星环导航">
      <Transition :name="direction">
        <div :key="page.start" class="row-of-stars">
          <component
            v-for="({ guide, target }, i) in nodes" :key="guide.slug"
            :is="'href' in target ? 'a' : RouterLink" v-bind="target"
            class="orbitNode" :class="{ 'is-hovered': hovered === guide.slug }"
            :style="nodeStyle(nodes.length, i)" :title="guide.title"
            @pointerenter="hover($event, guide)" @pointermove="hover($event, guide)"
            @pointerdown="onPointerDown" @pointerleave="clearHover" @pointercancel="clearHover"
          >
            <span class="orbHalo" aria-hidden="true"></span>
            <span class="orbIcon">
              <span class="orbDial" aria-hidden="true"></span>
              <GuideIcon :guide="guide" />
              <img v-if="cover && galleryPreview(guide)" :src="cover" class="orbPeek" alt="" @error="cover = ''" />
            </span>
            <span class="orbPin" aria-hidden="true"><i></i></span>
            <span class="orbName">{{ guide.title }}</span>
          </component>
        </div>
      </Transition>
    </nav>
    <p v-if="status" class="empty" role="status">{{ status }}</p>
    <div v-if="page.count > 1" id="tide">
      <div id="orbitControls">
        <button @click="select(page.current - 1)" id="prevPage" aria-label="上一页" title="上一页"><svg viewBox="0 0 60 24" width="56" height="24" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-width="1.2" d="M13 4 4 12l9 8M4 12h49M21 8l-4 4 4 4 4-4Z"/><path fill="currentColor" d="M2 12 9 9 7 12 9 15ZM49 12l4-2 5 2-5 2Z"/></svg></button>
        <span id="pageRead" aria-live="polite" aria-atomic="true">
          <strong>{{ String(page.current + 1).padStart(2, '0') }}</strong> / {{ String(page.count).padStart(2, '0') }}
        </span>
        <button @click="select(page.current + 1)" id="nextPage" aria-label="下一页" title="下一页"><svg viewBox="0 0 60 24" width="56" height="24" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-width="1.2" d="M47 4l9 8-9 8M7 12h49M39 8l-4 4 4 4 4-4Z"/><path fill="currentColor" d="M58 12l-7-3 2 3-2 3ZM11 12l-4-2-5 2 5 2Z"/></svg></button>
      </div>
      <nav id="pageJumps" ref="jumps" aria-label="选择星环页码" @touchstart.stop @wheel.stop>
        <button
          v-for="n in page.count" :key="n" :aria-label="'第 ' + n + ' 页'"
          :aria-current="n === page.current + 1 ? 'page' : undefined" @click="select(n - 1)"
        ></button>
      </nav>
    </div>
  </section>
  <Teleport defer to="#portal-tools">
    <button type="button" class="sky-switch" :aria-label="skyLabel" :title="skyLabel" @click="tree?.toggleSky()">
      <Sun v-if="eclipse" :size="20" /><Moon v-else :size="20" />
      <span>{{ skyLabel }}</span>
    </button>
  </Teleport>
  <GuideDirectory
    v-if="directoryOpen" :nodes="allNodes" :eclipse="eclipse" :status="status"
    @close="directoryOpen = false"
  />
</template>

<style scoped>
#homePage {
  position: relative;
  isolation: isolate;
  height: 100vh;
  height: 100svh;
  min-height: 540px;
  overflow: hidden;
  --glow: #ffca6b62;
}
#homePage[data-eclipse=true] { --gold: #cbeaff; --ivory: #f0f7ff; --glow: #a8d5ff62 }
#orbit, #constellation, .row-of-stars {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.orbitNode, :deep(.landscape) { touch-action: pan-y pinch-zoom }
#orbit { fill: none }
#orbit path { vector-effect: non-scaling-stroke; stroke: url(#thread); stroke-width: 1.12; opacity: .76 }
#orbit #ray {
  stroke: #fff9dc;
  stroke-dasharray: 1.7 52 3.5 442.8;
  stroke-linecap: round;
  stroke-width: 1.5;
  animation: sail 24s linear infinite;
  filter: drop-shadow(0 0 5px var(--gold));
}
#homePage[data-eclipse=true] #bow { stroke: #b1d1ed88 }
#homePage[data-eclipse=true] #ray { stroke: #e1f4ff }
@keyframes sail { from { stroke-dashoffset: 1000 } to { stroke-dashoffset: 0 } }
@keyframes dial-turn { to { transform: rotate(1turn) } }
@keyframes glow { 0%, 100% { scale: 1; opacity: .9 } 50% { scale: 1.22; opacity: 1 } }
.forward-enter-active, .back-enter-active { transition: opacity .37s, transform .48s cubic-bezier(.16,.82,.3,1) }
.forward-leave-active, .back-leave-active { transition: opacity .2s, transform .3s }
.forward-leave-active .orbitNode, .back-leave-active .orbitNode { pointer-events: none }
.forward-enter-from, .back-leave-to { opacity: 0; transform: translate(6%, -1%) }
.back-enter-from, .forward-leave-to { opacity: 0; transform: translate(-6%, -1%) }
.orbitNode {
  position: absolute;
  transform: translate(-50%, -50%);
  width: 19.3%;
  max-width: 300px;
  height: 125px;
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  isolation: isolate;
  --iconSize: clamp(29px, min(2.84vw, 4.72vh), 50px);
  color: var(--ivory);
  user-select: none;
}
.orbitNode::before { content: ""; position: absolute; inset: calc(50% - var(--iconSize) * 3.1 - 24px) 2% 0; background: radial-gradient(ellipse at 50% 70%,#050c2450,transparent 71%) }
.orbIcon {
  position: absolute;
  bottom: calc(50% + clamp(15px, 2.26vh, 24px));
  display: grid;
  place-items: center;
  width: var(--iconSize);
  height: var(--iconSize);
  color: var(--gold);
  filter: drop-shadow(0 3px 9px #02091c7a);
  transform: translateY(calc(-1 * var(--iconSize))) scale(1.92);
  isolation: isolate;
}
.orbIcon :deep(svg), .orbIcon :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: contain;
  stroke-width: 1.07;
}
.orbIcon :deep(img) { border-radius: 4px }
.orbIcon .orbPeek { position: absolute; inset: 0; object-fit: cover; border-radius: 50% }
.orbDial { position: absolute; inset: 0; z-index: -1; pointer-events: none }
.orbDial::before, .orbDial::after {
  content: "";
  position: absolute;
  inset: -25%;
  border-radius: 50%;
}
.orbDial::before {
  background: radial-gradient(circle, #233958ef, #0b1a31f7 60%, #091728fa 97%);
  border: .6px solid var(--gold);
  box-shadow: 0 0 0 1.3px #0b1b31, 0 0 0 1.65px var(--gold), 0 0 16px var(--glow);
}
.orbDial::after { inset: -36%; background: var(--gold); clip-path: polygon(50% 0,51.2% 4%,54% 6%,51.2% 7%,50% 12%,48.8% 7%,46% 6%,48.8% 4%) }
.orbName {
  position: absolute;
  top: calc(50% + clamp(13px, 1.9vh, 19px));
  font: 500 clamp(16px,min(1.51vw,2.85vh),26px)/1.4 var(--song);
  white-space: nowrap;
  letter-spacing: .095em;
  max-width: 99%;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0 4px 5px;
  text-shadow: 0 1px 6px #0a1743;
  transition: transform .38s, color .28s, text-shadow .35s;
}
.orbPin {
  position: relative;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  scale: 1.06;
  filter: drop-shadow(0 0 4px var(--glow));
}
.orbPin::before, .orbPin::after {
  content: "";
  position: absolute;
  inset: 2px;
  transform: rotate(45deg);
  border: 1px solid var(--gold);
  background: #132332;
  opacity: .93;
}
.orbPin::after { inset: -5px; opacity: .63; background: none }
.orbPin i { position: absolute; inset: -2px; z-index: 1; background: var(--gold); clip-path: var(--star); animation: glow 3s ease-in-out infinite; animation-delay: var(--lag) }
.orbHalo { position: absolute; pointer-events: none; width: 130px; height: 130px; background: radial-gradient(closest-side,var(--glow),transparent); z-index: -1; opacity: .92 }
.orbitNode:is(.is-hovered, :focus-visible) { z-index: 3 }
.orbitNode:is(.is-hovered, :focus-visible) .orbDial,
.orbitNode:is(.is-hovered, :focus-visible) .orbPin { animation: dial-turn .9s cubic-bezier(.23,.65,.24,1) }
.orbitNode:is(.is-hovered, :focus-visible) .orbName { transform: translateY(5px); color: var(--gold); text-shadow: 0 0 12px var(--glow), 0 2px 5px #02081a }
.orbitNode:focus-visible { outline: 1px solid var(--gold); outline-offset: 4px; border-radius: 8px }
.empty { position: absolute; top: 69%; left: 12%; font: 500 17px var(--song); color: #e5eaff }
#tide {
  position: absolute;
  bottom: max(calc(7.8% - 22px), calc(32px + env(safe-area-inset-bottom)));
  inset-inline: var(--inset);
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
  color: #e9eef7;
  pointer-events: none;
}
#orbitControls, #pageJumps { display: flex; align-items: center; position: relative; gap: 20px }
#orbitControls button, #pageJumps { pointer-events: auto }
#orbitControls button { color: #e4e2da; height: 44px; transition: transform .4s, color .35s }
#orbitControls button svg { width: 48px }
#orbitControls button:hover { color: var(--gold) }
#prevPage:hover { transform: translateX(-6px) }
#nextPage:hover { transform: translateX(6px) }
#pageRead { min-width: 76px; color: #acbaca; font: italic 17px Georgia, serif; text-align: center; font-variant-numeric: tabular-nums; white-space: nowrap }
#pageRead strong { color: var(--ivory); font: italic 25px Georgia, serif }
#pageJumps { gap: 2px; max-width: calc(100% - 254px); height: 41px; overflow-x: auto; scrollbar-width: none }
#pageJumps button { flex: none; width: 27px; height: 100%; display: grid; place-items: center }
#pageJumps button::before { content: ""; width: 6px; height: 6px; transform: rotate(45deg); border: 1px solid #b8c3cc; transition: background .26s, transform .27s, box-shadow .35s }
#pageJumps button:is(:hover,[aria-current=page])::before { background: var(--gold); transform: rotate(135deg); box-shadow: 0 0 0 2px #0a1625, 0 0 0 3px var(--gold), 0 0 15px var(--glow); border-color: var(--gold) }
#pageJumps button:focus-visible { outline-offset: -3px }
@media (max-width: 850px) { .orbName { letter-spacing: .04em } }
@media (max-width: 620px) {
  .orbitNode { width: 44%; height: 116px; --iconSize: 34px }
  .orbName { font-size: clamp(16px,4.63vw,22px); letter-spacing: .07em }
  .empty { left: 6%; top: 69%; font-size: 13px; width: 36%; text-align: center }
  #tide { bottom: calc(27px + env(safe-area-inset-bottom)); height: auto; flex-direction: column }
  #orbitControls { gap: 15px; height: 37px }
  #orbitControls button { height: 37px }
  #pageRead { font-size: 15px; min-width: 74px }
  #pageRead strong { font-size: 23px }
  #pageJumps { max-width: 94%; height: 33px; gap: 1px }
  #pageJumps button { width: clamp(24px,7.3vw,33px) }
}
@media (max-height: 680px) {
  .orbitNode { --iconSize: 28px }
  .orbName { font-size: 16px }
  #tide { flex-direction: row; bottom: calc(24px + env(safe-area-inset-bottom)) }
  #orbitControls { gap: 4px }
  #orbitControls button svg { width: 36px }
  #pageJumps { max-width: calc(100% - 165px) }
}
@media (prefers-reduced-motion: reduce) {
  #homePage :deep(*) { animation: none !important; transition: none !important }
}
</style>
