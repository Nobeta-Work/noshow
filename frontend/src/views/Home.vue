<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowDown, ArrowUpRight, Compass } from 'lucide-vue-next'
import { getPublicGuides } from '@/api/guides'
import type { GuidePublicListItem } from '@/types/guide'

type PortalGuide = Pick<GuidePublicListItem, 'slug' | 'title' | 'subtitle' | 'description' | 'logoUrl'>

const FALLBACK_ICON_URL = 'https://faramita.online/i/2026/07/07/4817229336bd48639830286ac148a095.png'

const fallbackGuides: PortalGuide[] = [
  { slug: 'guide', title: 'Guide', subtitle: '设计系统', description: 'Nobeta Guide', logoUrl: FALLBACK_ICON_URL },
  { slug: 'projects', title: 'Projects', subtitle: '实验记录', description: 'Nobeta Projects', logoUrl: FALLBACK_ICON_URL },
  { slug: 'notes', title: 'Notes', subtitle: '随手记', description: 'Nobeta Notes', logoUrl: FALLBACK_ICON_URL },
  { slug: 'about', title: 'About', subtitle: '关于 Nobeta', description: 'About Nobeta', logoUrl: FALLBACK_ICON_URL },
  { slug: 'archive', title: 'Archive', subtitle: '归档', description: 'Nobeta Archive', logoUrl: FALLBACK_ICON_URL },
  { slug: 'links', title: 'Links', subtitle: '外部连接', description: 'Nobeta Links', logoUrl: FALLBACK_ICON_URL },
  { slug: 'worlds', title: 'Worlds', subtitle: '世界与故事', description: 'Nobeta Worlds', logoUrl: FALLBACK_ICON_URL },
  { slug: 'gallery', title: 'Gallery', subtitle: '图像收藏', description: 'Nobeta Gallery', logoUrl: FALLBACK_ICON_URL },
  { slug: 'lab', title: 'Lab', subtitle: '试验场', description: 'Nobeta Lab', logoUrl: FALLBACK_ICON_URL },
  { slug: 'bbs', title: 'BBS', subtitle: '交流空间', description: 'Nobeta BBS', logoUrl: FALLBACK_ICON_URL },
  { slug: 'tools', title: 'Tools', subtitle: '工具集', description: 'Nobeta Tools', logoUrl: FALLBACK_ICON_URL },
  { slug: 'downloads', title: 'Downloads', subtitle: '下载', description: 'Nobeta Downloads', logoUrl: FALLBACK_ICON_URL },
  { slug: 'changelog', title: 'Changelog', subtitle: '更新记录', description: 'Nobeta Changelog', logoUrl: FALLBACK_ICON_URL },
  { slug: 'reading', title: 'Reading', subtitle: '阅读清单', description: 'Nobeta Reading', logoUrl: FALLBACK_ICON_URL },
  { slug: 'sketches', title: 'Sketches', subtitle: '草图', description: 'Nobeta Sketches', logoUrl: FALLBACK_ICON_URL },
  { slug: 'friends', title: 'Friends', subtitle: '友邻', description: 'Nobeta Friends', logoUrl: FALLBACK_ICON_URL },
  { slug: 'contact', title: 'Contact', subtitle: '联系', description: 'Contact Nobeta', logoUrl: FALLBACK_ICON_URL },
  { slug: 'status', title: 'Status', subtitle: '状态', description: 'Nobeta Status', logoUrl: FALLBACK_ICON_URL },
]

const pageRoot = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const viewportWidth = ref(1440)
const guides = ref<PortalGuide[]>([])
const activePage = ref(0)
const flagPage = ref(1)
const isTransitioning = ref(false)
const expandedMobileRows = ref<Record<number, 'left' | 'right'>>({})

const guideItems = computed(() => guides.value.length ? guides.value : fallbackGuides)
const visibleCount = computed(() => viewportWidth.value < 680 ? 3 : viewportWidth.value < 1080 ? 4 : 6)
const pageCount = computed(() => Math.max(1, Math.ceil(guideItems.value.length / visibleCount.value)))
const pageItems = computed(() => guideItems.value.slice(activePage.value * visibleCount.value, activePage.value * visibleCount.value + visibleCount.value))
const splitIndex = computed(() => Math.ceil(pageItems.value.length / 2))
const leftItems = computed(() => pageItems.value.slice(0, splitIndex.value))
const rightItems = computed(() => pageItems.value.slice(splitIndex.value))
const pageProgress = computed(() => pageCount.value <= 1 ? 0 : activePage.value / (pageCount.value - 1))
const boatStyle = computed(() => ({ left: `${15 + pageProgress.value * 70}%` }))
const currentPageLabel = computed(() => String(flagPage.value).padStart(2, '0'))

let transitionTimer: number | undefined
let flagTimer: number | undefined
let resizeObserver: ResizeObserver | undefined

async function loadGuides() {
  try {
    guides.value = await getPublicGuides()
  } catch {
    guides.value = []
  }
}

function goToPage(nextPage: number) {
  if (isTransitioning.value || pageCount.value <= 1) return
  const target = Math.max(0, Math.min(pageCount.value - 1, nextPage))
  if (target === activePage.value) return

  isTransitioning.value = true
  expandedMobileRows.value = {}
  activePage.value = target
  if (flagTimer) window.clearTimeout(flagTimer)
  if (transitionTimer) window.clearTimeout(transitionTimer)
  flagTimer = window.setTimeout(() => { flagPage.value = target + 1 }, 340)
  transitionTimer = window.setTimeout(() => { isTransitioning.value = false }, 900)
}

function goNext() { goToPage(activePage.value + 1) }
function goPrevious() { goToPage(activePage.value - 1) }

function estimateTextUnits(value: string) {
  return Array.from(value).reduce((total, character) => total + (/[^\u0000-\u00ff]/.test(character) ? 1 : 0.58), 0)
}

function cardWidthStyle(guide: PortalGuide) {
  const summary = guide.subtitle || guide.description
  const contentUnits = Math.max(estimateTextUnits(guide.title) * 1.15, estimateTextUnits(summary) * 0.72)
  const width = Math.min(31, Math.max(15.5, 12.6 + contentUnits * 0.7))
  return { '--card-width': `${width}rem` }
}

function toggleMobileCard(rowIndex: number, side: 'left' | 'right') {
  const nextRows = { ...expandedMobileRows.value }
  if (nextRows[rowIndex] === side) delete nextRows[rowIndex]
  else nextRows[rowIndex] = side
  expandedMobileRows.value = nextRows
}

function isMobileCardExpanded(rowIndex: number, side: 'left' | 'right') {
  return expandedMobileRows.value[rowIndex] === side
}

function handleLogoLoad(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  image.dataset.wide = String(image.naturalWidth / Math.max(image.naturalHeight, 1) > 1.8)
}

function handleWheel(event: WheelEvent) {
  if (Math.abs(event.deltaY) < 8) return
  event.deltaY > 0 ? goNext() : goPrevious()
}

function handleKeydown(event: KeyboardEvent) {
  const nextKeys = ['ArrowDown', 'ArrowRight', 'PageDown', 'd', 'D']
  const previousKeys = ['ArrowUp', 'ArrowLeft', 'PageUp', 'a', 'A']
  if (nextKeys.includes(event.key)) {
    event.preventDefault()
    goNext()
  } else if (previousKeys.includes(event.key)) {
    event.preventDefault()
    goPrevious()
  }
}

// The map is drawn on canvas so the animation does not rerender the Vue tree.
let animationFrame = 0
let canvasWidth = 0
let canvasHeight = 0
let devicePixelRatio = 1
let reduceMotion = false

function resizeCanvas() {
  const root = pageRoot.value
  const canvas = canvasRef.value
  if (!root || !canvas) return
  const bounds = root.getBoundingClientRect()
  canvasWidth = bounds.width
  canvasHeight = bounds.height
  devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.floor(canvasWidth * devicePixelRatio)
  canvas.height = Math.floor(canvasHeight * devicePixelRatio)
  canvas.style.width = `${canvasWidth}px`
  canvas.style.height = `${canvasHeight}px`
}

function drawIllustration(time: number) {
  const canvas = canvasRef.value
  if (!canvas || !canvasWidth || !canvasHeight) return
  const context = canvas.getContext('2d')
  if (!context) return

  context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
  context.clearRect(0, 0, canvasWidth, canvasHeight)
  context.lineCap = 'round'
  context.lineJoin = 'round'

  const motion = reduceMotion ? 0 : time * 0.00042
  const centerX = canvasWidth * 0.5
  const seaY = canvasHeight * (canvasWidth < 680 ? 0.69 : 0.64)
  const mountainWidth = Math.min(canvasWidth * (canvasWidth < 680 ? 0.62 : 0.34), 520)
  const mountainTop = canvasHeight * 0.13
  const mountainGap = canvasWidth < 680 ? 40 : 48
  const mountainBase = seaY - mountainGap
  const reflectionBase = seaY + mountainGap
  const reflectionApex = Math.min(canvasHeight - 18, seaY + (seaY - mountainTop))
  const triangleLeft = centerX - mountainWidth / 2
  const triangleRight = centerX + mountainWidth / 2

  for (let layer = 0; layer < 13; layer += 1) {
    const y = seaY + (layer - 5) * (canvasHeight < 680 ? 6 : 7)
    context.beginPath()
    for (let x = -30; x <= canvasWidth + 30; x += 16) {
      const wave = Math.sin(x * 0.012 + motion * (0.75 + layer * 0.035) + layer) * (4 + layer * 0.28)
      const secondary = Math.sin(x * 0.027 - motion * 0.45 + layer * 1.7) * 2.4
      const pointY = y + wave + secondary
      if (x === -30) context.moveTo(x, pointY)
      else context.lineTo(x, pointY)
    }
    context.strokeStyle = `rgba(232, 240, 235, ${0.22 - layer * 0.009})`
    context.lineWidth = layer === 5 ? 1.25 : 0.72
    context.stroke()
  }

  for (let line = 0; line < 30; line += 1) {
    const progress = line / 29
    const drift = Math.sin(motion * 1.1 + line * 1.34) * (4 + progress * 7)
    const apexX = centerX + Math.sin(motion * 0.7 + line) * 2.5
    const endX = triangleLeft + mountainWidth * progress + drift
    const bend = (progress - 0.5) * 90 + Math.sin(motion + line) * 15

    context.beginPath()
    context.moveTo(apexX, mountainTop + Math.sin(line + motion) * 2)
    context.bezierCurveTo(apexX + bend, mountainTop + (mountainBase - mountainTop) * 0.35, endX - bend * 0.55, mountainBase - (mountainBase - mountainTop) * 0.18, endX, mountainBase)
    context.strokeStyle = `rgba(240, 245, 239, ${0.16 + (line % 5) * 0.035})`
    context.lineWidth = line % 7 === 0 ? 1.1 : 0.65
    context.stroke()

    const reflectionStartX = triangleLeft + mountainWidth * progress - drift * 0.6
    context.beginPath()
    context.moveTo(reflectionStartX, reflectionBase)
    context.bezierCurveTo(
      reflectionStartX + bend * 0.45,
      reflectionBase + (reflectionApex - reflectionBase) * 0.24,
      centerX - bend * 0.7,
      reflectionBase + (reflectionApex - reflectionBase) * 0.7,
      apexX,
      reflectionApex,
    )
    context.strokeStyle = `rgba(212, 224, 220, ${0.045 + (line % 4) * 0.014})`
    context.lineWidth = 0.56
    context.stroke()
  }

  for (let particle = 0; particle < 36; particle += 1) {
    const x = (particle * 113 + Math.sin(motion * 0.6 + particle) * 18) % canvasWidth
    const y = (particle * 47 + Math.cos(motion * 0.4 + particle) * 14) % (seaY - 20)
    context.beginPath()
    context.arc(x, y, particle % 7 === 0 ? 1.35 : 0.7, 0, Math.PI * 2)
    context.fillStyle = `rgba(232, 240, 235, ${0.18 + (particle % 4) * 0.05})`
    context.fill()
  }
}

function animateIllustration(time: number) {
  drawIllustration(time)
  if (!reduceMotion) animationFrame = window.requestAnimationFrame(animateIllustration)
}

watch(pageCount, (count) => {
  if (activePage.value > count - 1) {
    activePage.value = Math.max(0, count - 1)
    flagPage.value = activePage.value + 1
  }
})

onMounted(() => {
  loadGuides()
  if (pageRoot.value) {
    resizeObserver = new ResizeObserver(() => {
      viewportWidth.value = pageRoot.value?.clientWidth ?? window.innerWidth
      resizeCanvas()
    })
    resizeObserver.observe(pageRoot.value)
  }
  viewportWidth.value = pageRoot.value?.clientWidth ?? window.innerWidth
  pageRoot.value?.focus({ preventScroll: true })
  resizeCanvas()
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  animateIllustration(performance.now())
})

onUnmounted(() => {
  window.cancelAnimationFrame(animationFrame)
  resizeObserver?.disconnect()
  if (transitionTimer) window.clearTimeout(transitionTimer)
  if (flagTimer) window.clearTimeout(flagTimer)
})
</script>

<template>
  <section
    ref="pageRoot"
    class="nobeta-home"
    :class="{ 'is-transitioning': isTransitioning }"
    tabindex="0"
    aria-label="Nobeta 个人门户"
    @wheel.prevent="handleWheel"
    @keydown="handleKeydown"
    @contextmenu.prevent="goNext"
  >
    <canvas ref="canvasRef" class="map-illustration" aria-hidden="true"></canvas>
    <div class="paper-noise" aria-hidden="true"></div>

    <div class="portal-stage">
      <div class="guide-layout" aria-label="Nobeta 导航">
        <div class="guide-column guide-column-left">
          <Transition name="page-left" mode="out-in">
            <div :key="activePage" class="guide-page">
              <article
                v-for="(guide, rowIndex) in leftItems"
                :key="guide.slug"
                class="guide-card guide-card-left"
                :class="{ 'is-expanded': isMobileCardExpanded(rowIndex, 'left') }"
                :style="cardWidthStyle(guide)"
              >
                <button
                  type="button"
                  class="guide-mobile-trigger"
                  :aria-expanded="isMobileCardExpanded(rowIndex, 'left')"
                  :aria-label="`${isMobileCardExpanded(rowIndex, 'left') ? '收起' : '展开'} ${guide.title}`"
                  @click.stop="toggleMobileCard(rowIndex, 'left')"
                >
                  <img v-if="guide.logoUrl" :src="guide.logoUrl" alt="" @load="handleLogoLoad" />
                  <Compass v-else :size="25" :stroke-width="1.2" />
                </button>
                <RouterLink :to="`/guide/${guide.slug}`" class="guide-card-link">
                  <span class="guide-icon" aria-hidden="true">
                    <img v-if="guide.logoUrl" :src="guide.logoUrl" alt="" @load="handleLogoLoad" />
                    <Compass v-else :size="25" :stroke-width="1.2" />
                  </span>
                  <span class="guide-copy">
                    <span class="guide-title">{{ guide.title }}</span>
                    <span class="guide-summary">{{ guide.subtitle || guide.description }}</span>
                  </span>
                  <ArrowUpRight class="guide-arrow" :size="19" :stroke-width="1.2" aria-hidden="true" />
                </RouterLink>
              </article>
            </div>
          </Transition>
        </div>

        <div class="guide-column guide-column-right">
          <Transition name="page-right" mode="out-in">
            <div :key="activePage" class="guide-page">
              <article
                v-for="(guide, rowIndex) in rightItems"
                :key="guide.slug"
                class="guide-card guide-card-right"
                :class="{ 'is-expanded': isMobileCardExpanded(rowIndex, 'right') }"
                :style="cardWidthStyle(guide)"
              >
                <button
                  type="button"
                  class="guide-mobile-trigger"
                  :aria-expanded="isMobileCardExpanded(rowIndex, 'right')"
                  :aria-label="`${isMobileCardExpanded(rowIndex, 'right') ? '收起' : '展开'} ${guide.title}`"
                  @click.stop="toggleMobileCard(rowIndex, 'right')"
                >
                  <img v-if="guide.logoUrl" :src="guide.logoUrl" alt="" @load="handleLogoLoad" />
                  <Compass v-else :size="25" :stroke-width="1.2" />
                </button>
                <RouterLink :to="`/guide/${guide.slug}`" class="guide-card-link">
                  <span class="guide-icon" aria-hidden="true">
                    <img v-if="guide.logoUrl" :src="guide.logoUrl" alt="" @load="handleLogoLoad" />
                    <Compass v-else :size="25" :stroke-width="1.2" />
                  </span>
                  <span class="guide-copy">
                    <span class="guide-title">{{ guide.title }}</span>
                    <span class="guide-summary">{{ guide.subtitle || guide.description }}</span>
                  </span>
                  <ArrowUpRight class="guide-arrow" :size="19" :stroke-width="1.2" aria-hidden="true" />
                </RouterLink>
              </article>
            </div>
          </Transition>
        </div>
      </div>

      <div class="boat-track" aria-hidden="true">
        <div class="boat" :style="boatStyle">
          <div class="boat-flag"><span>{{ currentPageLabel }}</span></div>
          <div class="boat-mast"></div>
          <div class="boat-hull"></div>
        </div>
      </div>

      <nav class="page-indicator" aria-label="分页导航">
        <button type="button" class="page-direction" :disabled="activePage === pageCount - 1 || isTransitioning" aria-label="下一页" @click="goNext">
          <ArrowDown :size="21" :stroke-width="1.25" />
        </button>
        <div class="page-dots">
          <button
            v-for="page in pageCount"
            :key="page"
            type="button"
            class="page-dot"
            :class="{ 'is-active': page === activePage + 1 }"
            :aria-label="`前往第 ${page} 页`"
            :aria-current="page === activePage + 1 ? 'page' : undefined"
            :disabled="isTransitioning"
            @click="goToPage(page - 1)"
          ></button>
        </div>
      </nav>
    </div>
  </section>
</template>

<style scoped>
.nobeta-home {
  --ink: #edf3ee;
  --ink-soft: rgba(237, 243, 238, 0.58);
  --ink-faint: rgba(237, 243, 238, 0.3);
  --aqua: #7fe6e0;
  position: relative;
  min-height: 100dvh;
  overflow: hidden;
  isolation: isolate;
  color: var(--ink);
  background: radial-gradient(circle at 50% 34%, rgba(47, 74, 75, 0.17), transparent 34%), #05090b;
  outline: none;
}

.map-illustration,
.paper-noise { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.map-illustration { z-index: -2; }
.paper-noise { z-index: -1; opacity: 0.16; mix-blend-mode: screen; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.18'/%3E%3C/svg%3E"); }

.portal-stage { position: relative; min-height: 100dvh; padding: 4.75rem 0 1rem; }
.guide-layout { position: absolute; z-index: 2; top: clamp(7.4rem, 16vh, 9.2rem); right: 0; left: 0; display: grid; grid-template-columns: 1fr 1fr; gap: clamp(8rem, 23vw, 24rem); pointer-events: none; }
.guide-column { min-width: 0; overflow: hidden; pointer-events: none; }
.guide-column-left { justify-items: start; }
.guide-column-right { justify-items: end; }
.guide-page { display: grid; align-content: start; gap: clamp(1rem, 2.2vh, 1.5rem); width: 100%; pointer-events: none; }
.guide-column-right .guide-page { justify-items: end; }
.guide-card { position: relative; width: var(--card-width); min-height: 5.35rem; color: var(--ink); border: 1px solid rgba(237, 243, 238, .72); background: rgba(5, 9, 11, .32); overflow: hidden; pointer-events: auto; transition: width 480ms cubic-bezier(.19,1,.22,1), transform 480ms cubic-bezier(.19,1,.22,1), background 260ms ease, border-color 260ms ease; }
.guide-card-left { border-left: 0; border-radius: 0 .25rem .58rem 0; }
.guide-card-right { border-right: 0; border-radius: .58rem 0 0 .25rem; }
.guide-card::before { content: ''; position: absolute; inset: .16rem; border: 1px solid rgba(237, 243, 238, .2); pointer-events: none; }
.guide-card-left::before { left: 0; border-left: 0; border-radius: 0 .55rem .25rem 0; }
.guide-card-right::before { right: 0; border-right: 0; border-radius: .25rem 0 0 .55rem; }
.guide-card:hover, .guide-card:focus-within { background: rgba(127, 230, 224, .07); border-color: var(--aqua); }
.guide-card-link { display: grid; grid-template-columns: 5.2rem max-content 1.3rem; align-items: center; gap: .85rem; min-height: 5.35rem; padding: .24rem 1rem .24rem .24rem; color: inherit; text-decoration: none; }
.guide-card-right .guide-card-link { padding-right: .24rem; padding-left: 1rem; }
.guide-icon { display: grid; place-items: center; align-self: stretch; width: 5.2rem; min-height: 4.85rem; color: var(--ink); background: rgba(237,243,238,.06); overflow: hidden; }
.guide-icon img, .guide-mobile-trigger img { width: 100%; height: 100%; object-fit: contain; }
.guide-icon img[data-wide='true'], .guide-mobile-trigger img[data-wide='true'] { object-fit: cover; }
.guide-copy { min-width: 0; display: grid; gap: .18rem; }
.guide-title { overflow: hidden; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(1.04rem, 1.3vw, 1.22rem); line-height: 1.1; text-overflow: ellipsis; white-space: nowrap; }
.guide-summary { overflow: hidden; color: var(--ink-soft); font-size: .72rem; letter-spacing: .08em; text-overflow: ellipsis; white-space: nowrap; }
.guide-arrow { color: var(--ink-soft); transition: color 260ms ease, transform 260ms ease; }
.guide-card:hover .guide-arrow, .guide-card:focus-within .guide-arrow { color: var(--aqua); transform: translate(.16rem, -.16rem); }
.guide-mobile-trigger { display: none; }

.boat-track { position: absolute; z-index: 3; top: 61.2%; left: 0; width: 100%; height: 5rem; pointer-events: none; }
.boat { position: absolute; bottom: .2rem; width: 4.8rem; height: 4rem; transform: translateX(-50%); transition: left 920ms cubic-bezier(.19,1,.22,1); animation: boat-bob 3.8s ease-in-out infinite; }
.boat-mast { position: absolute; left: 2.36rem; top: 0; width: 1px; height: 3.15rem; background: var(--ink); }
.boat-flag { position: absolute; top: .12rem; left: 2.42rem; display: grid; place-items: center; width: 2.1rem; height: 1.55rem; color: #05090b; background: var(--ink); clip-path: polygon(0 0, 100% 28%, 0 100%); font: 700 .7rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; transition: transform 320ms cubic-bezier(.19,1,.22,1); }
.boat-flag span { position: absolute; top: .27rem; left: .34rem; }
.is-transitioning .boat-flag { animation: flag-dip 680ms cubic-bezier(.19,1,.22,1); }
.boat-hull { position: absolute; bottom: .1rem; left: .2rem; width: 4.35rem; height: 1.12rem; border: 2px solid var(--ink); border-top: 0; border-radius: 0 0 1.6rem 1.4rem; transform: perspective(3rem) rotateX(-12deg); }
.boat-hull::before, .boat-hull::after { content: ''; position: absolute; top: .17rem; width: 1px; height: .78rem; background: var(--ink); }
.boat-hull::before { left: .75rem; } .boat-hull::after { right: .72rem; }

.page-indicator { position: absolute; z-index: 4; left: 50%; bottom: 1.15rem; display: grid; justify-items: center; gap: .55rem; transform: translateX(-50%); }
.page-direction { display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; color: var(--ink-soft); border: 0; background: transparent; cursor: pointer; transition: color 220ms ease, transform 220ms ease, opacity 220ms ease; }
.page-direction:hover:not(:disabled), .page-direction:focus-visible { color: var(--aqua); transform: translateY(.14rem); outline: none; }
.page-direction:disabled { opacity: .22; cursor: default; }
.page-dots { display: flex; align-items: center; gap: .65rem; }
.page-dot { width: .34rem; height: .34rem; padding: 0; border: 0; border-radius: 50%; background: rgba(237,243,238,.42); cursor: pointer; transition: background 220ms ease, transform 300ms cubic-bezier(.19,1,.22,1); }
.page-dot:hover, .page-dot:focus-visible { background: var(--ink); outline: none; }
.page-dot.is-active { background: var(--aqua); transform: scale(1.22); }
.page-dot:disabled { cursor: default; }

.page-left-enter-active, .page-left-leave-active, .page-right-enter-active, .page-right-leave-active { transition: opacity 360ms ease, transform 430ms cubic-bezier(.65,0,.35,1); }
.page-left-enter-from, .page-left-leave-to { opacity: 0; transform: translateX(-105%); }
.page-right-enter-from, .page-right-leave-to { opacity: 0; transform: translateX(105%); }
@keyframes boat-bob { 0%, 100% { transform: translateX(-50%) translateY(0); } 50% { transform: translateX(-50%) translateY(-.28rem); } }
@keyframes flag-dip { 0%, 100% { transform: translateY(0); } 42% { transform: translateY(.55rem); } }

@media (max-width: 680px) {
  .portal-stage { padding: 4.35rem 0 1rem; }
  .guide-layout { top: 7.15rem; grid-template-columns: 1fr 1fr; gap: 0; }
  .guide-column { overflow: visible; }
  .guide-page { gap: .8rem; }
  .guide-column-right .guide-page { justify-items: unsafe end; }
  .guide-card { width: 4.65rem; min-height: 4.65rem; }
  .guide-card.is-expanded { width: min(82vw, 20rem); z-index: 5; }
  .guide-card-right.is-expanded { transform: translateX(min(0px, calc(50vw - min(82vw, 20rem)))); }
  .guide-card-link { grid-template-columns: 1fr auto; gap: .55rem; min-height: 4.65rem; padding: .45rem .85rem .45rem 5.25rem; pointer-events: none; }
  .guide-card-right .guide-card-link { grid-template-columns: auto 1fr; padding: .45rem 5.25rem .45rem .85rem; }
  .guide-card-right .guide-copy { grid-column: 2; grid-row: 1; text-align: right; }
  .guide-card-right .guide-arrow { grid-column: 1; grid-row: 1; transform: rotate(-90deg); }
  .guide-card.is-expanded .guide-card-link { pointer-events: auto; }
  .guide-card .guide-copy, .guide-card .guide-arrow { opacity: 0; transition: opacity 180ms ease 0ms; }
  .guide-card.is-expanded .guide-copy, .guide-card.is-expanded .guide-arrow { opacity: 1; transition-delay: 180ms; }
  .guide-icon { display: none; }
  .guide-mobile-trigger { position: absolute; z-index: 2; top: .18rem; bottom: .18rem; display: grid; place-items: center; width: 4.25rem; padding: .15rem; color: var(--ink); border: 0; background: rgba(237,243,238,.06); cursor: pointer; overflow: hidden; }
  .guide-card-left .guide-mobile-trigger { left: 0; }
  .guide-card-right .guide-mobile-trigger { right: 0; }
  .guide-title { font-size: 1rem; }
  .guide-summary { font-size: .65rem; }
  .boat-track { top: 68%; }
  .page-indicator { bottom: .95rem; }
}
@media (prefers-reduced-motion: reduce) {
  .guide-card, .boat, .boat-flag, .page-direction, .page-dot, .page-left-enter-active, .page-left-leave-active, .page-right-enter-active, .page-right-leave-active { animation: none; transition: none; }
}
</style>
