<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const props = withDefaults(defineProps<{
  size?: number
  ballSize?: number
}>(), {
  size: 340,
  ballSize: 7,
})

const canvasRef = ref<HTMLCanvasElement | null>(null)
let rafId = 0
let progress = 0

interface Vertex {
  x: number
  y: number
}

// 三角形顶点（等边，顶点朝上）
function getVertices(s: number): Vertex[] {
  const cx = s / 2
  const cy = s / 2 + 10 // 略微下移，视觉居中
  const r = s * 0.40
  return [
    { x: cx, y: cy - r },           // 顶
    { x: cx - r * 0.866, y: cy + r * 0.5 }, // 左下
    { x: cx + r * 0.866, y: cy + r * 0.5 }, // 右下
  ]
}

// 沿三边插值位置（0-3 范围）
function posOnTriangle(t: number, v: Vertex[]): Vertex {
  let localT = t - Math.floor(t)
  if (localT < 0) localT += 1
  const i0 = (Math.floor(t % 3) + 3) % 3
  const i1 = (i0 + 1) % 3
  const v0 = v[i0]!
  const v1 = v[i1]!
  return {
    x: v0.x + (v1.x - v0.x) * localT,
    y: v0.y + (v1.y - v0.y) * localT,
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  canvas.width = props.size * dpr
  canvas.height = props.size * dpr
  canvas.style.width = `${props.size}px`
  canvas.style.height = `${props.size}px`
  ctx.scale(dpr, dpr)

  const vertices = getVertices(props.size)

  // 轨迹历史：记录最近的位置点用于绘制轨迹
  const trail: { x: number; y: number }[] = []
  const MAX_TRAIL_POINTS = 360

  // 速度：慢速，约每帧前进 0.004
  const SPEED = 0.004

  function draw() {
    if (!ctx) return
    ctx.clearRect(0, 0, props.size, props.size)

    const currentPos = posOnTriangle(progress, vertices)

    // 记录到轨迹
    trail.push({ x: currentPos.x, y: currentPos.y })

    // 只保留覆盖 2/3 周长的轨迹点数
    if (trail.length > MAX_TRAIL_POINTS) {
      trail.shift()
    }

    // 绘制轨迹线：渐变透明度（从旧到新，透明→不透明）
    const startIdx = Math.floor(trail.length * (1 / 6))
    for (let i = startIdx + 1; i < trail.length; i++) {
      const alpha = (i - startIdx) / (trail.length - startIdx)
      ctx.strokeStyle = '#111111'
      ctx.lineWidth = 1.5
      ctx.globalAlpha = alpha * 0.6
      ctx.beginPath()
      ctx.moveTo(trail[i - 1]!.x, trail[i - 1]!.y)
      ctx.lineTo(trail[i]!.x, trail[i]!.y)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    // 绘制小球
    ctx.fillStyle = '#111111'
    ctx.beginPath()
    ctx.arc(currentPos.x, currentPos.y, props.ballSize / 2, 0, Math.PI * 2)
    ctx.fill()

    // 小球光晕
    ctx.fillStyle = 'rgba(17, 17, 17, 0.12)'
    ctx.beginPath()
    ctx.arc(currentPos.x, currentPos.y, props.ballSize * 1.2, 0, Math.PI * 2)
    ctx.fill()

    progress += SPEED
    if (progress >= 3) progress -= 3

    rafId = requestAnimationFrame(draw)
  }

  rafId = requestAnimationFrame(draw)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
})
</script>

<template>
  <canvas ref="canvasRef" class="triangle-orbit"></canvas>
</template>

<style scoped>
.triangle-orbit {
  display: block;
}
</style>
