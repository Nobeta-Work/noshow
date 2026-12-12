<script lang="ts">
// These belong to the document. A trip to a guide or the gallery preserves the tree.
const seed = Math.floor(Math.random() * 0x100000000)
let overrideUntil = 0
let age = 0
</script>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { makeTree, type TreeScene } from './tree.js'
import { syncLights, type Lantern } from './lanterns.js'
import { skyAt } from './sky'
import { online } from '@/composables/usePresence'

const emit = defineEmits<{ phase: [eclipse: boolean]; browse: [] }>()
const eclipse = ref(false)
const canvas = ref<HTMLCanvasElement>()
const diskStyle = ref<Record<string, string>>({})
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const hardware = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
const low = (hardware.hardwareConcurrency || 8) <= 4 || (hardware.deviceMemory || 8) <= 4 || !!hardware.connection?.saveData
const lights: Lantern[] = []
let scene: TreeScene | undefined
let sizeKey = ''
let frame = 0
let last = 0
let alarm: number | undefined
let resizeTimer: number | undefined
let observer: ResizeObserver | undefined
let fade: HTMLCanvasElement | undefined

function paint() {
  syncLights(lights, online.value, age, innerWidth <= 620, motion.matches)
  scene?.draw(age, motion.matches, lights)
}

function stop() {
  window.clearTimeout(alarm)
  window.clearTimeout(resizeTimer)
  cancelAnimationFrame(frame)
  frame = last = 0
}

function tick(time: number) {
  if (document.hidden || motion.matches || !scene) return
  if (!last || time - last >= 1000 / (low ? 20 : 30) - 1) {
    if (last) age += Math.min(.14, (time - last) / 1000)
    last = time
    paint()
  }
  frame = requestAnimationFrame(tick)
}

function render() {
  stop()
  const el = canvas.value
  if (!el || document.hidden) return
  const w = el.clientWidth
  const h = el.clientHeight
  if (!w || !h) return
  const scale = Math.min(low ? 1 : devicePixelRatio || 1, 2, Math.sqrt((low ? 1450000 : 2800000) / (w * h)))
  const key = [w, h, scale, motion.matches, eclipse.value].join('/')
  if (key !== sizeKey) {
    el.width = Math.round(w * scale)
    el.height = Math.round(h * scale)
    const ctx = el.getContext('2d', { alpha: false })
    if (!ctx) return
    const grow = !motion.matches && age < 3.6 && (!scene || scene.growing)
    scene = makeTree(ctx, w, h, scale, seed, low, grow, eclipse.value)
    sizeKey = key
    const { x, y, r } = scene.disk
    diskStyle.value = { left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px' }
  }
  paint()
  if (!motion.matches) frame = requestAnimationFrame(tick)
}

function refresh(toggle = false) {
  if (document.hidden) return
  const now = new Date()
  const sky = skyAt(now, overrideUntil)
  const next = toggle ? !eclipse.value : sky.eclipse
  overrideUntil = next === sky.night ? 0 : sky.boundary
  const el = canvas.value
  if (el && scene && eclipse.value !== next && !low && !motion.matches && typeof el.animate === 'function') {
    fade?.remove()
    const snapshot = document.createElement('canvas')
    snapshot.width = el.width
    snapshot.height = el.height
    snapshot.getContext('2d')?.drawImage(el, 0, 0)
    snapshot.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
    el.after(snapshot)
    fade = snapshot
    const animation = snapshot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: scene.growing ? 230 : 820, easing: 'ease-out' })
    animation.onfinish = () => {
      snapshot.remove()
      if (fade === snapshot) fade = undefined
    }
  }
  eclipse.value = next
  emit('phase', next)
  render()
  alarm = window.setTimeout(() => refresh(), Math.max(1, sky.boundary - Date.now()))
}

defineExpose({ toggleSky: () => refresh(true) })

function wind(event: PointerEvent) {
  if (!scene || motion.matches || !canvas.value) return
  const bounds = canvas.value.getBoundingClientRect()
  scene.breeze(event.clientX - bounds.left, event.clientY - bounds.top, age, event.type === 'pointerdown')
}
function resume() { refresh() }
function visibility() { document.hidden ? stop() : refresh() }

watch(online, () => {
  if (motion.matches && !document.hidden) paint()
})

onMounted(() => {
  refresh()
  observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(resume, 130)
  })
  if (canvas.value) observer.observe(canvas.value)
  motion.addEventListener('change', resume)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', stop)
  window.addEventListener('pageshow', resume)
  window.addEventListener('focus', resume)
})
onUnmounted(() => {
  stop()
  observer?.disconnect()
  fade?.remove()
  scene = undefined
  motion.removeEventListener('change', resume)
  document.removeEventListener('visibilitychange', visibility)
  window.removeEventListener('pagehide', stop)
  window.removeEventListener('pageshow', resume)
  window.removeEventListener('focus', resume)
})
</script>

<template>
  <div class="landscape" @pointermove="wind" @pointerdown="wind">
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <button
      class="disk" type="button" :style="diskStyle"
      aria-haspopup="dialog" aria-label="打开卡片导航" title="打开卡片导航"
      @click="emit('browse')"
    ></button>
  </div>
</template>

<style scoped>
.landscape, canvas { position: absolute; inset: 0; width: 100%; height: 100% }
.landscape { background: radial-gradient(ellipse at center, #112644, #040b19 78%) }
.disk { position: absolute; border-radius: 50%; clip-path: circle(50%); background: transparent; border: 0; padding: 0 }
.disk:focus-visible { outline: 2px solid var(--ivory); outline-offset: -4px }
</style>
