<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowDown, ArrowUpRight, Compass } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import { getPublicGuides } from '@/api/guides'
import { useTheme } from '@/composables/useTheme'
import { GUIDE_DATA_SOURCE, getPublicGuideProjects } from '@/config/guideProjects'
import type { GuidePublicListItem } from '@/types/guide'

type PortalGuide = Pick<GuidePublicListItem, 'slug' | 'title' | 'subtitle' | 'description' | 'logoUrl' | 'status' | 'mainUrl'>

const pageRoot = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const viewportWidth = ref(1440)
const viewportHeight = ref(900)
const guides = ref<PortalGuide[]>(getPublicGuideProjects())
const activePage = ref(0)
const flagPage = ref(1)
const isTransitioning = ref(false)
const expandedMobileCards = ref<Record<'left' | 'right', number[]>>({ left: [], right: [] })
const { isDark } = useTheme()

const guideItems = computed(() => guides.value)
const visibleCount = computed(() => {
  if (viewportWidth.value < 680) return viewportHeight.value >= 860 ? 8 : 6
  return 6
})
const pageCount = computed(() => Math.max(1, Math.ceil(guideItems.value.length / visibleCount.value)))
const pageItems = computed(() => guideItems.value.slice(activePage.value * visibleCount.value, activePage.value * visibleCount.value + visibleCount.value))
const splitIndex = computed(() => Math.ceil(pageItems.value.length / 2))
const leftItems = computed(() => pageItems.value.slice(0, splitIndex.value))
const rightItems = computed(() => pageItems.value.slice(splitIndex.value))
const pageProgress = computed(() => pageCount.value <= 1 ? 0 : activePage.value / (pageCount.value - 1))
const boatWrapPhase = ref<'idle' | 'exit' | 'reset' | 'enter'>('idle')
const boatStyle = computed(() => {
  if (boatWrapPhase.value === 'exit') return { left: '112%' }
  if (boatWrapPhase.value === 'reset') return { left: '-12%', transition: 'none' }
  if (boatWrapPhase.value === 'enter') return { left: '15%' }
  return { left: `${15 + pageProgress.value * 70}%` }
})
const currentPageLabel = computed(() => String(flagPage.value))

let transitionTimer: number | undefined
let flagTimer: number | undefined
let boatExitTimer: number | undefined
let boatEnterTimer: number | undefined
let boatFinishTimer: number | undefined
let resizeObserver: ResizeObserver | undefined
let touchStartX = 0
let touchStartY = 0

async function loadGuides() {
  const staticGuides = getPublicGuideProjects()
  if (GUIDE_DATA_SOURCE === 'STATIC') {
    guides.value = staticGuides
    return
  }

  try {
    guides.value = await getPublicGuides()
  } catch {
    guides.value = staticGuides
  }
}

function goToPage(nextPage: number) {
  if (isTransitioning.value || pageCount.value <= 1) return
  const target = Math.max(0, Math.min(pageCount.value - 1, nextPage))
  if (target === activePage.value) return

  isTransitioning.value = true
  expandedMobileCards.value = { left: [], right: [] }
  activePage.value = target
  if (flagTimer) window.clearTimeout(flagTimer)
  if (transitionTimer) window.clearTimeout(transitionTimer)
  flagTimer = window.setTimeout(() => { flagPage.value = target + 1 }, 340)
  transitionTimer = window.setTimeout(() => { isTransitioning.value = false }, 900)
}

function loopToFirstPage() {
  if (isTransitioning.value || pageCount.value <= 1) return

  if (reduceMotion) {
    expandedMobileCards.value = { left: [], right: [] }
    activePage.value = 0
    flagPage.value = 1
    boatWrapPhase.value = 'idle'
    return
  }

  isTransitioning.value = true
  expandedMobileCards.value = { left: [], right: [] }
  boatWrapPhase.value = 'exit'
  if (flagTimer) window.clearTimeout(flagTimer)
  if (transitionTimer) window.clearTimeout(transitionTimer)
  if (boatExitTimer) window.clearTimeout(boatExitTimer)
  if (boatEnterTimer) window.clearTimeout(boatEnterTimer)
  if (boatFinishTimer) window.clearTimeout(boatFinishTimer)

  boatExitTimer = window.setTimeout(() => {
    boatWrapPhase.value = 'reset'
    activePage.value = 0
    flagPage.value = 1

    boatEnterTimer = window.setTimeout(() => {
      boatWrapPhase.value = 'enter'
      boatFinishTimer = window.setTimeout(() => {
        boatWrapPhase.value = 'idle'
        isTransitioning.value = false
      }, 800)
    }, 34)
  }, 390)
}

function goNext() {
  if (activePage.value === pageCount.value - 1) loopToFirstPage()
  else goToPage(activePage.value + 1)
}
function goPrevious() { goToPage(activePage.value - 1) }

function handleTouchStart(event: TouchEvent) {
  const touch = event.changedTouches[0]
  if (!touch) return
  touchStartX = touch.clientX
  touchStartY = touch.clientY
}

function handleTouchEnd(event: TouchEvent) {
  if (viewportWidth.value >= 680) return
  const touch = event.changedTouches[0]
  if (!touch) return
  const deltaX = touch.clientX - touchStartX
  const scrollDeltaY = touchStartY - touch.clientY
  if (Math.abs(scrollDeltaY) < 38 || Math.abs(scrollDeltaY) < Math.abs(deltaX) * 1.15) return
  scrollDeltaY > 0 ? goNext() : goPrevious()
}

function estimateTextUnits(value: string) {
  return Array.from(value).reduce((total, character) => total + (/[^\u0000-\u00ff]/.test(character) ? 1 : 0.58), 0)
}

function cardWidthStyle(guide: PortalGuide) {
  const headingUnits = estimateTextUnits(guide.title) * 1.08
    + estimateTextUnits(guide.subtitle ?? '') * 0.72
    + (guide.subtitle ? 1.1 : 0)
  const descriptionUnits = estimateTextUnits(guide.description) * 0.66
  const contentUnits = Math.max(headingUnits, descriptionUnits)
  const width = Math.min(31, Math.max(15.5, 12.2 + contentUnits * 0.72))
  return { '--card-width': `${width}rem` }
}

function toggleMobileCard(rowIndex: number, side: 'left' | 'right') {
  const oppositeSide = side === 'left' ? 'right' : 'left'
  const isExpanded = expandedMobileCards.value[side].includes(rowIndex)

  expandedMobileCards.value = {
    ...expandedMobileCards.value,
    [side]: isExpanded
      ? expandedMobileCards.value[side].filter(index => index !== rowIndex)
      : [...expandedMobileCards.value[side], rowIndex],
    [oppositeSide]: expandedMobileCards.value[oppositeSide].filter(index => index !== rowIndex),
  }
}

function isMobileCardExpanded(rowIndex: number, side: 'left' | 'right') {
  return expandedMobileCards.value[side].includes(rowIndex)
}

function handleLogoLoad(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  image.dataset.wide = String(image.naturalWidth / Math.max(image.naturalHeight, 1) > 1.8)
}

function isRedirectGuide(guide: PortalGuide) {
  return guide.status === 'REDIRECT' && Boolean(guide.mainUrl)
}

function guideLinkComponent(guide: PortalGuide) {
  return isRedirectGuide(guide) ? 'a' : RouterLink
}

function guideLinkProps(guide: PortalGuide) {
  return isRedirectGuide(guide)
    ? { href: guide.mainUrl }
    : { to: `/guide/${guide.slug}` }
}

function handleWheel(event: WheelEvent) {
  if (Math.abs(event.deltaY) < 8) return
  event.deltaY > 0 ? goNext() : goPrevious()
}

function handleKeydown(event: KeyboardEvent) {
  const nextKeys = ['ArrowDown', 'ArrowRight', 'PageDown', 's', 'S', 'd', 'D']
  const previousKeys = ['ArrowUp', 'ArrowLeft', 'PageUp', 'w', 'W', 'a', 'A']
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

type IllustrationPoint = {
  x: number
  y: number
}

const TRIANGLE_EDGE_LINE_COUNT = 13
const TRIANGLE_CURVE_SEGMENTS = 80
const OCEAN_LINE_COUNT = 15

function seededUnit(seed: number) {
  const value = Math.sin(seed * 91.733 + 17.137) * 43758.5453
  return value - Math.floor(value)
}

function clampUnit(value: number) {
  return Math.max(0, Math.min(1, value))
}

function drawTriangleFlow(
  context: CanvasRenderingContext2D,
  nodes: [IllustrationPoint, IllustrationPoint, IllustrationPoint],
  motion: number,
  opacityScale: number,
  seedOffset: number,
  lineColor: string,
  biasTowardBase = false,
) {
  for (let edgeIndex = 0; edgeIndex < nodes.length; edgeIndex += 1) {
    const start = nodes[edgeIndex]!
    const end = nodes[(edgeIndex + 1) % nodes.length]!
    const inwardNode = nodes[(edgeIndex + 2) % nodes.length]!
    const isBaseEdge = biasTowardBase && edgeIndex === 1
    const isSideEdge = biasTowardBase && edgeIndex !== 1

    for (let lineIndex = 0; lineIndex < TRIANGLE_EDGE_LINE_COUNT; lineIndex += 1) {
      const seed = seedOffset + edgeIndex * 17 + lineIndex * 3.71
      const phase = seededUnit(seed) * Math.PI * 2
      const speed = 0.42 + seededUnit(seed + 1) * 0.46
      const tangentScale = isBaseEdge ? 1.12 : isSideEdge ? 0.68 : 1
      const tangentDrift = (seededUnit(seed + 2) - 0.5) * 0.055 * tangentScale
      const lobeCapacity = 1 + Math.floor(seededUnit(seed + 3) * 3)
      let strongestDepthProbability = 0

      context.beginPath()
      for (let segment = 0; segment <= TRIANGLE_CURVE_SEGMENTS; segment += 1) {
        const progress = segment / TRIANGLE_CURVE_SEGMENTS
        let inwardPowerSum = 0

        for (let lobeIndex = 0; lobeIndex < lobeCapacity; lobeIndex += 1) {
          const lobeSeed = seed + 9.7 + lobeIndex * 5.13
          const centerSpacing = (lobeIndex + 1) / (lobeCapacity + 1)
          const center = clampUnit(centerSpacing + (seededUnit(lobeSeed) - 0.5) * 0.07)
          const widthBase = lobeCapacity === 1 ? 0.155 : lobeCapacity === 2 ? 0.115 : 0.09
          const width = widthBase + seededUnit(lobeSeed + 1) * 0.035
          const lobePhase = phase + seededUnit(lobeSeed + 2) * Math.PI * 2
          const lobeTide =
            Math.sin(motion * (speed * (0.72 + lobeIndex * 0.16)) + lobePhase) * 0.57
            + Math.sin(motion * (speed * 0.37) - lobePhase * 1.31) * 0.3
            + Math.cos(motion * (speed * 1.43) + lobePhase * 0.41) * 0.13
          const probabilityShift = isBaseEdge ? 0.14 : isSideEdge ? -0.16 : 0
          const depthProbability = clampUnit(0.5 + lobeTide * 0.5 + probabilityShift)
          const depthExponent = isBaseEdge ? 2.4 : isSideEdge ? 3.8 : 3.05
          const maximumDepth = isBaseEdge ? 0.84 : isSideEdge ? 0.46 : 0.64
          const lobeDepth = Math.pow(depthProbability, depthExponent) * maximumDepth
          const distance = (progress - center) / width
          const bell = Math.exp(-0.5 * distance * distance)
          const localRipple = 1 + Math.sin(progress * Math.PI * 4 + motion * speed + lobePhase) * 0.025
          const lobeAmount = lobeDepth * bell * localRipple
          inwardPowerSum += Math.pow(lobeAmount, 4)
          strongestDepthProbability = Math.max(strongestDepthProbability, depthProbability)
        }

        let inwardAmount = Math.pow(inwardPowerSum, 0.25)
        if (segment === 0 || segment === TRIANGLE_CURVE_SEGMENTS) inwardAmount = 0
        const endpointEnvelope = Math.sin(Math.PI * progress)
        const handDrawnInward =
          (
            Math.sin(progress * Math.PI * (5 + seededUnit(seed + 21) * 3) + phase * 1.7)
            + Math.sin(progress * Math.PI * (11 + seededUnit(seed + 22) * 4) - phase * 0.8) * 0.42
          )
          * endpointEnvelope
          * (0.007 + seededUnit(seed + 23) * 0.005)
        inwardAmount = clampUnit(inwardAmount + handDrawnInward)
        const handDrawnTangent =
          Math.sin(progress * Math.PI * (7 + seededUnit(seed + 24) * 4) + phase * 2.1)
          * endpointEnvelope
          * 0.0032
        const alongEdge = clampUnit(
          progress
          + tangentDrift
            * Math.sin(Math.PI * progress)
            * Math.sin(motion * speed * 0.57 + phase + progress * Math.PI * 2)
          + handDrawnTangent,
        )
        const edgeX = start.x + (end.x - start.x) * alongEdge
        const edgeY = start.y + (end.y - start.y) * alongEdge
        const x = edgeX + (inwardNode.x - edgeX) * inwardAmount
        const y = edgeY + (inwardNode.y - edgeY) * inwardAmount

        if (segment === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }

      const edgeWeight = 1 - strongestDepthProbability
      context.strokeStyle = `rgba(${lineColor}, ${(0.2 + edgeWeight * 0.17) * opacityScale})`
      context.lineWidth =
        (1.42 + seededUnit(seed + 4) * 0.68 + edgeWeight * 0.28)
        * (0.82 + opacityScale * 0.18)
      context.stroke()
    }
  }
}

function drawOcean(
  context: CanvasRenderingContext2D,
  width: number,
  seaY: number,
  motion: number,
  compact: boolean,
  lineColor: string,
) {
  const bandHeight = compact ? 8 : 10
  const amplitudeScale = compact ? 0.78 : 1

  for (let layer = 0; layer < OCEAN_LINE_COUNT; layer += 1) {
    const seed = 311 + layer * 7.19
    const depth = layer / (OCEAN_LINE_COUNT - 1)
    const phase = seededUnit(seed) * Math.PI * 2
    const direction = seededUnit(seed + 1) > 0.5 ? 1 : -1
    const speed = 0.34 + seededUnit(seed + 2) * 0.72
    const laneJitter = (seededUnit(seed + 3) - 0.5) * (compact ? 2 : 3)
    const laneY = seaY + (depth - 0.5) * bandHeight + laneJitter
    const longFrequency = 0.0052 + seededUnit(seed + 4) * 0.0043
    const middleFrequency = 0.011 + seededUnit(seed + 5) * 0.006
    const fineFrequency = 0.021 + seededUnit(seed + 6) * 0.008
    const longAmplitude = (13 + seededUnit(seed + 7) * 9) * amplitudeScale
    const middleAmplitude = (1.2 + seededUnit(seed + 8) * 1.3) * amplitudeScale
    const fineAmplitude = (0.25 + seededUnit(seed + 9) * 0.3) * amplitudeScale
    const crestCenter = width * (0.12 + seededUnit(seed + 10) * 0.76)
    const crestWidth = width * (0.1 + seededUnit(seed + 11) * 0.15)
    const crestAmplitude = (1 + seededUnit(seed + 12) * 1.2) * amplitudeScale
    const isPrimaryRidge = layer === 5 || layer === 8

    context.beginPath()
    for (let x = -36; x <= width + 36; x += compact ? 9 : 12) {
      const travel = motion * speed * direction
      const longWave = Math.sin(x * longFrequency + travel + phase) * longAmplitude
      const middleWave =
        Math.sin(x * middleFrequency - travel * 0.61 + phase * 1.73) * middleAmplitude
      const fineWave =
        Math.sin(x * fineFrequency + travel * 1.31 - phase * 0.47) * fineAmplitude
      const crestDistance = (x - crestCenter) / crestWidth
      const crestEnvelope = Math.exp(-0.5 * crestDistance * crestDistance)
      const localCrest =
        Math.sin(x * (middleFrequency * 0.72) + travel * 0.83 + phase * 0.29)
        * crestAmplitude
        * crestEnvelope
      const handDrawnWave =
        (
          Math.sin(x * (0.024 + seededUnit(seed + 15) * 0.012) + phase * 2.3 + travel * 0.18)
          + Math.sin(x * (0.052 + seededUnit(seed + 16) * 0.016) - phase * 1.4) * 0.42
        )
        * (1.45 + seededUnit(seed + 17) * 1.35)
        * amplitudeScale
      const pointY = laneY + longWave + middleWave + fineWave + localCrest + handDrawnWave

      if (x === -36) context.moveTo(x, pointY)
      else context.lineTo(x, pointY)
    }

    const depthFade = 1 - depth * 0.38
    const opacity = isPrimaryRidge
      ? 0.6 * depthFade
      : (0.22 + seededUnit(seed + 13) * 0.18) * depthFade
    context.strokeStyle = `rgba(${lineColor}, ${opacity})`
    context.lineWidth = isPrimaryRidge
      ? 2.15 + seededUnit(seed + 14) * 0.72
      : 0.9 + seededUnit(seed + 14) * 0.95
    context.stroke()
  }
}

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
  const lineColor = isDark.value ? '238, 245, 240' : '31, 42, 41'
  const centerX = canvasWidth * 0.5
  const seaY = canvasHeight * (canvasWidth < 680 ? 0.69 : 0.64)
  const mountainWidth = Math.min(canvasWidth * (canvasWidth < 680 ? 0.62 : 0.34), 520)
  const mountainTop = canvasHeight * 0.13
  const reflectionApex = Math.min(canvasHeight - 18, seaY + (seaY - mountainTop))
  const triangleLeft = centerX - mountainWidth / 2
  const triangleRight = centerX + mountainWidth / 2
  const mountainNodes: [IllustrationPoint, IllustrationPoint, IllustrationPoint] = [
    { x: centerX, y: mountainTop },
    { x: triangleLeft, y: seaY },
    { x: triangleRight, y: seaY },
  ]
  const reflectionNodes: [IllustrationPoint, IllustrationPoint, IllustrationPoint] = [
    { x: triangleLeft, y: seaY },
    { x: centerX, y: reflectionApex },
    { x: triangleRight, y: seaY },
  ]

  drawOcean(context, canvasWidth, seaY, motion, canvasWidth < 680, lineColor)

  drawTriangleFlow(context, mountainNodes, motion, 1, 11, lineColor, true)
  drawTriangleFlow(context, reflectionNodes, motion * 0.82 + 1.7, 0.48, 73, lineColor)

  for (let particle = 0; particle < 36; particle += 1) {
    const x = (particle * 113 + Math.sin(motion * 0.6 + particle) * 18) % canvasWidth
    const y = (particle * 47 + Math.cos(motion * 0.4 + particle) * 14) % (seaY - 20)
    context.beginPath()
    context.arc(x, y, particle % 7 === 0 ? 1.35 : 0.7, 0, Math.PI * 2)
    context.fillStyle = `rgba(${lineColor}, ${0.18 + (particle % 4) * 0.05})`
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

watch(isDark, () => {
  if (reduceMotion) drawIllustration(performance.now())
})

onMounted(() => {
  loadGuides()
  if (pageRoot.value) {
    resizeObserver = new ResizeObserver(() => {
      viewportWidth.value = pageRoot.value?.clientWidth ?? window.innerWidth
      viewportHeight.value = pageRoot.value?.clientHeight ?? window.innerHeight
      resizeCanvas()
    })
    resizeObserver.observe(pageRoot.value)
  }
  viewportWidth.value = pageRoot.value?.clientWidth ?? window.innerWidth
  viewportHeight.value = pageRoot.value?.clientHeight ?? window.innerHeight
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
  if (boatExitTimer) window.clearTimeout(boatExitTimer)
  if (boatEnterTimer) window.clearTimeout(boatEnterTimer)
  if (boatFinishTimer) window.clearTimeout(boatFinishTimer)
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
    @touchstart.passive="handleTouchStart"
    @touchend.passive="handleTouchEnd"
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
                <component :is="guideLinkComponent(guide)" v-bind="guideLinkProps(guide)" class="guide-card-link">
                  <span class="guide-icon" aria-hidden="true">
                    <img v-if="guide.logoUrl" :src="guide.logoUrl" alt="" @load="handleLogoLoad" />
                    <Compass v-else :size="25" :stroke-width="1.2" />
                  </span>
                  <span class="guide-copy">
                    <span class="guide-heading">
                      <span class="guide-title">{{ guide.title }}</span>
                      <span v-if="guide.subtitle" class="guide-subtitle">{{ guide.subtitle }}</span>
                    </span>
                    <span class="guide-description">{{ guide.description }}</span>
                  </span>
                  <ArrowUpRight class="guide-arrow" :size="19" :stroke-width="1.2" aria-hidden="true" />
                </component>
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
                <component :is="guideLinkComponent(guide)" v-bind="guideLinkProps(guide)" class="guide-card-link">
                  <span class="guide-icon" aria-hidden="true">
                    <img v-if="guide.logoUrl" :src="guide.logoUrl" alt="" @load="handleLogoLoad" />
                    <Compass v-else :size="25" :stroke-width="1.2" />
                  </span>
                  <span class="guide-copy">
                    <span class="guide-heading">
                      <span class="guide-title">{{ guide.title }}</span>
                      <span v-if="guide.subtitle" class="guide-subtitle">{{ guide.subtitle }}</span>
                    </span>
                    <span class="guide-description">{{ guide.description }}</span>
                  </span>
                  <ArrowUpRight class="guide-arrow" :size="19" :stroke-width="1.2" aria-hidden="true" />
                </component>
              </article>
            </div>
          </Transition>
        </div>
      </div>

      <div class="boat-track">
        <button type="button" class="boat" :class="`is-${boatWrapPhase}`" :style="boatStyle" :disabled="isTransitioning" aria-label="下一页" @click="goNext">
          <div class="boat-drawing">
            <div class="boat-flag"><span>{{ currentPageLabel }}</span></div>
            <div class="boat-mast"></div>
            <div class="boat-hull">
              <span class="boat-fold boat-fold-left"></span>
              <span class="boat-fold boat-fold-right"></span>
            </div>
          </div>
        </button>
      </div>

      <nav class="page-indicator" aria-label="分页导航">
        <button type="button" class="page-direction" :disabled="isTransitioning" aria-label="下一页" @click="goNext">
          <ArrowDown class="page-direction-arrow" :size="23" :stroke-width="1.4" />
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
  --ink: var(--portal-ink);
  --ink-soft: var(--portal-ink-soft);
  --ink-faint: var(--portal-ink-faint);
  --aqua: var(--portal-accent);
  --surface: var(--portal-surface);
  --surface-soft: var(--portal-surface-soft);
  --surface-border: var(--portal-border);
  --surface-border-soft: var(--portal-border-soft);
  --accent-wash: var(--portal-accent-wash);
  --flag-ink: var(--portal-flag-ink);
  --dot: var(--portal-dot);
  --noise-opacity: var(--portal-noise-opacity);
  --noise-blend: var(--portal-noise-blend);
  position: relative;
  min-height: 100dvh;
  overflow: hidden;
  isolation: isolate;
  color: var(--ink);
  background: var(--portal-home-background);
  outline: none;
  transition: color 350ms ease, background 350ms ease;
}

.map-illustration,
.paper-noise { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.map-illustration { z-index: -2; }
.paper-noise { z-index: -1; opacity: var(--noise-opacity); mix-blend-mode: var(--noise-blend); background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.18'/%3E%3C/svg%3E"); }

.portal-stage { position: relative; min-height: 100dvh; padding: 4.75rem 0 1rem; }
.guide-layout { position: absolute; z-index: 2; top: clamp(7.4rem, 16vh, 9.2rem); right: 0; left: 0; display: grid; grid-template-columns: 1fr 1fr; gap: clamp(8rem, 23vw, 24rem); pointer-events: none; }
.guide-column { min-width: 0; margin-top: -.3rem; padding-top: .3rem; overflow: hidden; pointer-events: none; }
.guide-column-left { justify-items: start; }
.guide-column-right { justify-items: end; }
.guide-page { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: clamp(1rem, 2.2vh, 1.5rem); width: 100%; pointer-events: none; }
.guide-column-right .guide-page { justify-items: end; }
.guide-card { --card-lift: 0rem; position: relative; width: var(--card-width); min-height: 5.35rem; color: var(--ink); border: 1px solid color-mix(in srgb, var(--surface-border) 88%, transparent); background: linear-gradient(105deg, var(--surface-soft), transparent 42%), var(--surface); box-shadow: 0 .45rem 1.35rem color-mix(in srgb, var(--ink) 7%, transparent); overflow: hidden; pointer-events: auto; transform: translateY(var(--card-lift)); transition: width 480ms cubic-bezier(.19,1,.22,1), transform 480ms cubic-bezier(.19,1,.22,1), color 350ms ease, background 350ms ease, border-color 350ms ease, box-shadow 350ms ease; }
.guide-card-left { border-left: 0; border-radius: 0 .25rem .58rem 0; }
.guide-card-right { border-right: 0; border-radius: .58rem 0 0 .25rem; }
.guide-card:hover, .guide-card:focus-within { --card-lift: -.16rem; background: linear-gradient(105deg, var(--accent-wash), transparent 58%), var(--surface); border-color: var(--aqua); box-shadow: 0 .72rem 1.65rem color-mix(in srgb, var(--ink) 12%, transparent); }
.guide-card-link { position: relative; display: grid; grid-template-columns: 5.35rem minmax(0, 1fr) auto; align-items: center; gap: .7rem; min-height: 5.35rem; padding: .18rem .38rem .18rem .18rem; color: inherit; text-decoration: none; }
.guide-card-right .guide-card-link { padding-right: .18rem; padding-left: .62rem; }
.guide-icon { position: relative; display: grid; place-items: center; align-self: stretch; width: 5.35rem; min-height: 4.99rem; color: var(--ink); background: transparent; overflow: hidden; }
.guide-icon img, .guide-mobile-trigger img { width: 90%; height: 90%; object-fit: contain; filter: contrast(1.03); transition: transform 420ms cubic-bezier(.19,1,.22,1), filter 320ms ease; }
.guide-icon img[data-wide='true'], .guide-mobile-trigger img[data-wide='true'] { object-fit: cover; }
.guide-card:hover .guide-icon img, .guide-card:focus-within .guide-icon img { transform: scale(1.045) rotate(-.35deg); filter: contrast(1.08); }
.guide-copy { min-width: 0; display: grid; gap: .3rem; }
.guide-heading { display: flex; align-items: baseline; gap: .52rem; min-width: 0; white-space: nowrap; }
.guide-title { overflow: hidden; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(1.05rem, 1.3vw, 1.24rem); font-weight: 500; line-height: 1.08; letter-spacing: .015em; text-overflow: ellipsis; white-space: nowrap; }
.guide-subtitle { flex: 0 1 auto; overflow: hidden; color: var(--ink-soft); font-size: .66rem; line-height: 1.2; letter-spacing: .09em; text-overflow: ellipsis; white-space: nowrap; }
.guide-description { overflow: hidden; color: var(--ink-soft); font-size: .67rem; line-height: 1.25; letter-spacing: .055em; text-overflow: ellipsis; white-space: nowrap; }
.guide-arrow { color: var(--ink-soft); transition: color 260ms ease, transform 260ms ease; }
.guide-card:hover .guide-arrow, .guide-card:focus-within .guide-arrow { color: var(--aqua); transform: translate(.12rem, -.12rem); }
.guide-mobile-trigger { display: none; }

.boat-track { position: absolute; z-index: 3; top: 64%; left: 0; width: 100%; height: 0; pointer-events: none; }
.boat { position: absolute; bottom: -.12rem; width: 6.35rem; height: 5.05rem; padding: 0; color: inherit; border: 0; background: transparent; cursor: pointer; pointer-events: auto; transform: translateX(-50%); transition: left 920ms cubic-bezier(.19,1,.22,1); animation: boat-bob 3.8s ease-in-out infinite; }
.boat.is-exit { transition: left 390ms cubic-bezier(.58,.04,.92,.45); }
.boat.is-reset { transition: none; }
.boat.is-enter { transition: left 620ms cubic-bezier(.12,.72,.2,1); }
.boat:disabled { cursor: default; }
.boat:focus-visible { outline: 1px solid var(--aqua); outline-offset: .12rem; }
.boat-drawing { position: absolute; bottom: 0; left: 50%; width: 5.2rem; height: 4.25rem; transform-origin: 50% 92%; animation: boat-rock 5.2s ease-in-out infinite; will-change: transform; }
.boat-mast { position: absolute; left: 2.48rem; top: .04rem; width: 1px; height: 3.34rem; background: var(--ink); box-shadow: 1.5px 0 0 color-mix(in srgb, var(--ink) 34%, transparent); transform: rotate(-.65deg); transform-origin: bottom; }
.boat-flag { position: absolute; top: .14rem; left: 2.5rem; display: grid; place-items: center; width: 2.18rem; height: 1.52rem; color: var(--ink); background: var(--ink); clip-path: polygon(0 0, 100% 27%, 0 100%); filter: drop-shadow(1px .5px 0 color-mix(in srgb, var(--ink) 38%, transparent)); font: 700 .72rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; transform: rotate(.7deg); transform-origin: left center; transition: color 350ms ease, background 350ms ease, transform 320ms cubic-bezier(.19,1,.22,1); }
.boat-flag::before { content: ''; position: absolute; inset: 1.5px 2px 1.5px 1px; background: var(--flag-ink); clip-path: polygon(0 0, 100% 29%, 0 100%); transform: rotate(-.4deg); }
.boat-flag span { position: absolute; z-index: 1; top: .27rem; left: .4rem; }
.is-transitioning .boat-flag { animation: flag-dip 680ms cubic-bezier(.19,1,.22,1); }
.boat-hull { position: absolute; bottom: .08rem; left: .08rem; width: 5rem; height: 1.48rem; border: 1.5px solid var(--ink); border-top-width: 1px; border-radius: 0 0 42% 36% / 0 0 78% 70%; background: var(--ink); clip-path: polygon(1% 6%, 99% 0, 82% 76%, 64% 100%, 30% 94%, 8% 64%); transform: rotate(-.55deg) perspective(3rem) rotateX(-9deg); overflow: hidden; }
.boat-hull::before { content: ''; position: absolute; top: .14rem; right: 8%; left: 8%; height: 1px; background: var(--flag-ink); opacity: .82; transform: rotate(-1deg); }
.boat-hull::after { content: ''; position: absolute; top: .18rem; left: 50%; width: 1px; height: 1.08rem; background: var(--flag-ink); opacity: .7; transform: rotate(17deg); transform-origin: top center; }
.boat-fold { position: absolute; top: .2rem; width: 1px; height: 1.06rem; background: var(--flag-ink); opacity: .66; transform-origin: top center; }
.boat-fold-left { left: 50%; transform: rotate(30deg); }
.boat-fold-right { left: 50%; transform: rotate(-28deg); }

.page-indicator { position: absolute; z-index: 4; left: 50%; bottom: 1.15rem; display: grid; justify-items: center; gap: .68rem; transform: translateX(-50%); }
.page-direction { position: relative; display: grid; place-items: center; width: 3.3rem; height: 2.35rem; padding: 0; color: var(--ink); border: 0; background: transparent; cursor: pointer; transition: color 220ms ease, transform 220ms ease, opacity 220ms ease; }
.page-direction:not(:disabled) .page-direction-arrow { animation: page-arrow-drift 1.65s cubic-bezier(.45,.05,.55,.95) infinite; will-change: transform; }
.page-direction::before, .page-direction::after { content: ''; position: absolute; top: 50%; width: .3rem; height: .3rem; background: var(--ink-faint); clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); transform: translateY(-50%); transition: background 220ms ease, transform 260ms cubic-bezier(.19,1,.22,1); }
.page-direction::before { left: .28rem; }
.page-direction::after { right: .28rem; }
.page-direction:hover:not(:disabled), .page-direction:focus-visible { color: var(--aqua); transform: translateY(.14rem); outline: none; }
.page-direction:hover:not(:disabled)::before, .page-direction:focus-visible::before { background: var(--aqua); transform: translate(-.12rem, -50%) scale(1.08); }
.page-direction:hover:not(:disabled)::after, .page-direction:focus-visible::after { background: var(--aqua); transform: translate(.12rem, -50%) scale(1.08); }
.page-direction:focus-visible { outline: 1px solid var(--aqua); outline-offset: .12rem; }
.page-direction:disabled { opacity: .3; cursor: default; }
.page-dots { display: flex; align-items: center; gap: .72rem; min-height: 1rem; }
.page-dots::before, .page-dots::after { content: ''; width: .52rem; height: 1px; background: var(--ink-faint); transform: rotate(-4deg); }
.page-dots::after { transform: rotate(4deg); }
.page-dot { width: .42rem; height: .42rem; padding: 0; border: 0; border-radius: 50%; background: var(--dot); cursor: pointer; transition: background 220ms ease, box-shadow 260ms ease, transform 300ms cubic-bezier(.19,1,.22,1); }
.page-dot:hover, .page-dot:focus-visible { background: var(--ink); outline: none; }
.page-dot:focus-visible { box-shadow: 0 0 0 .2rem var(--accent-wash); }
.page-dot.is-active { background: var(--aqua); box-shadow: 0 0 0 .22rem var(--accent-wash); transform: scale(1.28); }
.page-dot:disabled { cursor: default; }

.page-left-enter-active, .page-left-leave-active, .page-right-enter-active, .page-right-leave-active { transition: opacity 360ms ease, transform 430ms cubic-bezier(.65,0,.35,1); }
.page-left-enter-from, .page-left-leave-to { opacity: 0; transform: translateX(-105%); }
.page-right-enter-from, .page-right-leave-to { opacity: 0; transform: translateX(105%); }
@keyframes boat-bob { 0%, 100% { transform: translateX(-50%) translateY(.06rem); } 48% { transform: translateX(-50%) translateY(-.48rem); } 76% { transform: translateX(-50%) translateY(-.12rem); } }
@keyframes boat-rock { 0%, 100% { transform: translateX(calc(-50% - .12rem)) scale(1.2) rotate(-2deg) skewX(-.42deg); } 27% { transform: translateX(calc(-50% + .08rem)) scale(1.2) rotate(1.05deg) skewX(.25deg); } 58% { transform: translateX(calc(-50% + .14rem)) scale(1.2) rotate(2.3deg) skewX(.52deg); } 82% { transform: translateX(calc(-50% - .08rem)) scale(1.2) rotate(-1.15deg) skewX(-.28deg); } }
@keyframes flag-dip { 0%, 100% { transform: translateY(0) rotate(.7deg); } 42% { transform: translateY(.55rem) rotate(-.8deg); } }
@keyframes page-arrow-drift { 0%, 100% { transform: translateY(-.18rem); } 50% { transform: translateY(.28rem); } }

@media (max-width: 680px) {
  .portal-stage { padding: 4.35rem 0 1rem; }
  .guide-layout { top: 7.15rem; grid-template-columns: 1fr 1fr; gap: 0; }
  .guide-column { overflow: visible; }
  .guide-page { gap: .8rem; }
  .guide-column-right .guide-page { justify-items: unsafe end; }
  .guide-card { --card-lift: 0rem; width: 4.65rem; min-height: 4.65rem; transform: none; }
  .guide-card:hover, .guide-card:focus-within { --card-lift: 0rem; }
  .guide-card.is-expanded { width: min(82vw, 20rem); z-index: 5; }
  .guide-card-right.is-expanded { transform: none; }
  .guide-card-link { grid-template-columns: 1fr auto; gap: .55rem; min-height: 4.65rem; padding: .45rem .85rem .45rem 5.25rem; pointer-events: none; }
  .guide-card-right .guide-card-link { grid-template-columns: auto 1fr; padding: .45rem 5.25rem .45rem .85rem; }
  .guide-card-right .guide-copy { grid-column: 2; grid-row: 1; text-align: right; }
  .guide-card-right .guide-heading { justify-content: flex-end; }
  .guide-card-right .guide-arrow { grid-column: 1; grid-row: 1; transform: rotate(-90deg); }
  .guide-card.is-expanded .guide-card-link { pointer-events: auto; }
  .guide-card .guide-copy, .guide-card .guide-arrow { opacity: 0; transition: opacity 180ms ease 0ms; }
  .guide-card.is-expanded .guide-copy, .guide-card.is-expanded .guide-arrow { opacity: 1; transition-delay: 180ms; }
  .guide-icon { display: none; }
  .guide-mobile-trigger { position: absolute; z-index: 2; top: .18rem; bottom: .18rem; display: grid; place-items: center; width: 4.25rem; padding: .15rem; color: var(--ink); border: 0; background: var(--surface-soft); cursor: pointer; overflow: hidden; }
  .guide-card-left .guide-mobile-trigger { left: 0; }
  .guide-card-right .guide-mobile-trigger { right: 0; }
  .guide-title { font-size: 1rem; }
  .guide-subtitle { font-size: .61rem; }
  .guide-description { font-size: .62rem; }
  .boat-track { top: 69%; }
  .page-indicator { bottom: .95rem; }
}
@media (prefers-reduced-motion: reduce) {
  .guide-card, .boat, .boat-drawing, .boat-flag, .page-direction, .page-direction-arrow, .page-dot, .page-left-enter-active, .page-left-leave-active, .page-right-enter-active, .page-right-leave-active { animation: none; transition: none; }
}
</style>
