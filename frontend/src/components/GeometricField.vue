<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)
let rafId = 0

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  phase: number
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  let width = 0
  let height = 0

  const PARTICLE_COUNT = 50
  const CONNECTION_DIST = 120
  const MOUSE_DIST = 180

  const particles: Particle[] = []
  let mouseX = -1000
  let mouseY = -1000

  function resize() {
    const rect = canvas!.getBoundingClientRect()
    width = rect.width
    height = rect.height
    canvas!.width = width * dpr
    canvas!.height = height * dpr
    ctx!.scale(dpr, dpr)
  }

  function initParticles() {
    particles.length = 0
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 1.2 + 0.4,
        phase: Math.random() * Math.PI * 2,
      })
    }
  }

  function handleMouseMove(e: MouseEvent) {
    const rect = canvas!.getBoundingClientRect()
    mouseX = e.clientX - rect.left
    mouseY = e.clientY - rect.top
  }

  function handleMouseLeave() {
    mouseX = -1000
    mouseY = -1000
  }

  function draw() {
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)

    const isDark = document.documentElement.classList.contains('dark')
    const lineColor = isDark ? '255, 255, 255' : '0, 0, 0'
    const dotColor = isDark ? '255, 255, 255' : '0, 0, 0'

    // Update and draw particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]!

      // Gentle floating motion with sine wave
      p.phase += 0.006
      p.x += p.vx + Math.sin(p.phase) * 0.12
      p.y += p.vy + Math.cos(p.phase * 0.7) * 0.08

      // Wrap around edges
      if (p.x < -10) p.x = width + 10
      if (p.x > width + 10) p.x = -10
      if (p.y < -10) p.y = height + 10
      if (p.y > height + 10) p.y = -10

      // Mouse repulsion
      const dx = p.x - mouseX
      const dy = p.y - mouseY
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < MOUSE_DIST && dist > 0) {
        const force = (MOUSE_DIST - dist) / MOUSE_DIST
        p.x += (dx / dist) * force * 1.5
        p.y += (dy / dist) * force * 1.5
      }

      // Draw dot
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${dotColor}, ${0.25 + Math.sin(p.phase) * 0.12})`
      ctx.fill()
    }

    // Draw connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const p1 = particles[i]!
        const p2 = particles[j]!
        const dx = p1.x - p2.x
        const dy = p1.y - p2.y
        const dist = Math.sqrt(dx * dx + dy * dy)

        if (dist < CONNECTION_DIST) {
          const alpha = (1 - dist / CONNECTION_DIST) * 0.12
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.strokeStyle = `rgba(${lineColor}, ${alpha})`
          ctx.lineWidth = 0.5
          ctx.stroke()
        }
      }
    }

    // Draw mouse connections
    if (mouseX > -100) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!
        const dx = p.x - mouseX
        const dy = p.y - mouseY
        const dist = Math.sqrt(dx * dx + dy * dy)

        if (dist < MOUSE_DIST) {
          const alpha = (1 - dist / MOUSE_DIST) * 0.15
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(mouseX, mouseY)
          ctx.strokeStyle = `rgba(${lineColor}, ${alpha})`
          ctx.lineWidth = 0.5
          ctx.stroke()
        }
      }
    }

    rafId = requestAnimationFrame(draw)
  }

  resize()
  initParticles()
  rafId = requestAnimationFrame(draw)

  window.addEventListener('resize', () => {
    resize()
    initParticles()
  })
  canvas.addEventListener('mousemove', handleMouseMove)
  canvas.addEventListener('mouseleave', handleMouseLeave)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
})
</script>

<template>
  <canvas ref="canvasRef" class="geometric-field"></canvas>
</template>

<style scoped>
.geometric-field {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
