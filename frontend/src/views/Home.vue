<!--
  Home 视图组件
  主页面，支持普通网格视图和塔罗牌3D视图切换
-->
<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BASE_NAV_LINKS, type NavLink } from '@/config/navConfig'
import NavCard from '@/components/NavCard.vue'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { RotateCw, Sparkles, LayoutGrid } from 'lucide-vue-next'
import { getPublicGuides } from '@/api/guides'
import { ApiError } from '@/types/api'
import type { GuidePublicListItem } from '@/types/guide'
import { GUIDE_PROJECTS } from '@/config/guideProjects'

const router = useRouter()
const guides = ref<GuidePublicListItem[]>([])
const guidesLoading = ref(false)
const guidesError = ref('')

// --- 模式切换 ---
const isTarotMode = ref(false)

// --- Grid View 逻辑 ---
const navLinks = computed<NavLink[]>(() => [
  ...BASE_NAV_LINKS,
  ...guides.value.map((guide, index) => ({
    id: BASE_NAV_LINKS.length + index + 1,
    title: guide.title,
    subtitle: guide.subtitle ?? '',
    url: `/guide/${guide.slug}`,
    iconPath: guide.logoUrl ?? '',
    description: guide.description,
  })),
])

const fallbackNavLinks = GUIDE_PROJECTS.map((project) => ({
  id: project.id,
  title: project.title,
  subtitle: project.subtitle,
  url: `/guide/${project.slug}`,
  iconPath: project.iconPath,
  description: project.description,
}))

const displayLinks = computed(() => navLinks.value.length > 0 ? navLinks.value : fallbackNavLinks)

const gridColsClass = computed(() => {
  const displayCount = displayLinks.value.length
  if (displayCount === 1) return 'grid-cols-1 max-w-2xl mx-auto'
  else if (displayCount === 2) return 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
  else if (displayCount === 3) return 'grid-cols-1 md:grid-cols-3 max-w-6xl mx-auto'
  else return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
})

// --- Tarot View 逻辑 ---
const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const activeIndex = ref(0)
const isPinching = ref(false)
const selectedId = ref<number | null>(null)
const revealedId = ref<number | null>(null) // 新增：已翻开的卡片ID
const cameraRotation = ref(0)
const hasCameraPermission = ref(false)
const isModelLoading = ref(false) // 新增：模型加载状态
const imageErrors = ref<Record<number, boolean>>({})

let handLandmarker: HandLandmarker | undefined
let cameraStream: MediaStream | undefined
let lastVideoTime = -1
let animationFrameId: number
let lastPalmX = -1
let isVisionInitialized = false

function handleImageError(id: number) {
  imageErrors.value[id] = true
}

async function loadGuides() {
  guidesLoading.value = true
  guidesError.value = ''

  try {
    guides.value = await getPublicGuides()
  } catch (error) {
    guidesError.value = error instanceof ApiError ? error.message : 'GUIDE 列表加载失败'
  } finally {
    guidesLoading.value = false
  }
}

// 切换模式处理
watch(isTarotMode, async (newVal) => {
  if (newVal) {
    // 进入塔罗模式
    
    // 初始化粒子背景
    await initParticleBackground() // 确保 canvas 存在后初始化
    window.addEventListener('keydown', handleKeydown)
    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    // 兼容触摸设备
    window.addEventListener('touchstart', handleTouchStart)
    window.addEventListener('touchmove', handleTouchMove)
    window.addEventListener('touchend', handleTouchEnd)
    
    // 初始化视觉模型
    if (!isVisionInitialized) {
      isModelLoading.value = true
      try {
        await initVision()
        isVisionInitialized = true
      } catch (error) {
        console.error("Failed to init vision:", error)
      } finally {
        isModelLoading.value = false
      }
    }
    
    await startCamera()
    if (videoRef.value) {
      // 只有当数据加载完毕后才开始检测，防止宽高为0导致报错
      videoRef.value.onloadeddata = () => {
         // 开始循环
         detectHands()
      }
    }
  } else {
    // 退出塔罗模式
    stopCamera()
    if (animationFrameId) cancelAnimationFrame(animationFrameId)
    window.removeEventListener('keydown', handleKeydown)
    window.removeEventListener('mousedown', handleMouseDown)
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('mouseup', handleMouseUp)
    window.removeEventListener('touchstart', handleTouchStart)
    window.removeEventListener('touchmove', handleTouchMove)
    window.removeEventListener('touchend', handleTouchEnd)
    
    // 重置状态
    isPinching.value = false
    revealedId.value = null
  }
})

// 鼠标/触摸 拖拽逻辑
let isDragging = false
let startX = 0
let startActiveIndex = 0

function handleMouseDown(e: MouseEvent) {
  startDrag(e.clientX)
}

function handleMouseMove(e: MouseEvent) {
  moveDrag(e.clientX)
}

function handleMouseUp() {
  endDrag()
}

function handleTouchStart(e: TouchEvent) {
  const touch = e.touches.item(0)
  if (touch) {
    startDrag(touch.clientX)
  }
}

function handleTouchMove(e: TouchEvent) {
  const touch = e.touches.item(0)
  if (touch) {
    if (isDragging) e.preventDefault()
    moveDrag(touch.clientX)
  }
}

function handleTouchEnd() {
  endDrag()
}

function startDrag(x: number) {
  if (!isTarotMode.value) return
  isDragging = true
  startX = x
  startActiveIndex = activeIndex.value
}

function moveDrag(x: number) {
  if (!isTarotMode.value || !isDragging) return
  
  const deltaX = x - startX
  // 灵敏度系数
  const sensitivity = 0.005 
  
  // 防抖/平滑处理：使用加权平均或其他方式？
  // 简单的防抖通常指减少触发频率，但这里需要实时跟随。
  // 用户提到的“防抖”在手势移动（MediaPipe）中更常见，因为手部识别会有微小抖动。
  // 这里是鼠标/触摸拖拽，通常比较稳定。
  // 但如果是指 MediaPipe 的手势控制：
  
  const newIndex = startActiveIndex - deltaX * sensitivity
  // 限制范围
  activeIndex.value = Math.max(-0.5, Math.min(displayLinks.value.length - 0.5, newIndex))
}

// 增加手势移动防抖 (MediaPipe)
// 使用简单的低通滤波器 (Low Pass Filter) 或移动平均
const handPositions: number[] = []
const SMOOTHING_FACTOR = 5 // 移动平均窗口大小

function smoothHandPosition(rawX: number): number {
    handPositions.push(rawX)
    if (handPositions.length > SMOOTHING_FACTOR) {
        handPositions.shift()
    }
    const sum = handPositions.reduce((a, b) => a + b, 0)
    return sum / handPositions.length
}

function endDrag() {
  isDragging = false
}

function handleKeydown(e: KeyboardEvent) {
  if (!isTarotMode.value) return
  
  switch(e.key) {
    case 'ArrowLeft':
      activeIndex.value = Math.max(-0.5, activeIndex.value - 1)
      break
    case 'ArrowRight':
      activeIndex.value = Math.min(displayLinks.value.length - 0.5, activeIndex.value + 1)
      break
    case 'ArrowUp':
      // 触发悬浮
      isPinching.value = true
      break
    case 'ArrowDown':
      // 解除悬浮
      isPinching.value = false
      break
    case 'Enter':
    case ' ':
      // 确认选择
      if (isPinching.value) {
        const roundedIndex = Math.round(activeIndex.value)
        if (Math.abs(activeIndex.value - roundedIndex) < 0.4) {
             const currentLink = displayLinks.value[roundedIndex]
             if (currentLink && selectedId.value !== currentLink.id) {
               handleSelect(currentLink)
             }
        }
      }
      break
  }
}

async function initVision() {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
  )
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 1
  })
}

async function startCamera() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: true })
    if (videoRef.value) {
      videoRef.value.srcObject = cameraStream
      videoRef.value.play()
      hasCameraPermission.value = true
    }
  } catch (e) {
    console.error("Camera permission denied or error:", e)
    hasCameraPermission.value = false
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop())
    cameraStream = undefined
  }
}

function rotateCamera() {
  cameraRotation.value = (cameraRotation.value + 90) % 360
}

function detectHands() {
  if (!isTarotMode.value) return // 退出模式停止检测

  // 如果 video 没有准备好，或者没有宽高，或者模型没加载好，就下一帧再试
  if (!videoRef.value || !handLandmarker || videoRef.value.readyState < 2) {
    animationFrameId = requestAnimationFrame(detectHands)
    return
  }

  let startTimeMs = performance.now()
  if (lastVideoTime !== videoRef.value.currentTime) {
    lastVideoTime = videoRef.value.currentTime
    const results = handLandmarker.detectForVideo(videoRef.value, startTimeMs)
    
    if (results.landmarks && results.landmarks.length > 0) {
      const landmarks = results.landmarks[0]
      if (landmarks && landmarks.length > 8) {
        const thumbTip = landmarks[4]
        const indexTip = landmarks[8]
        const palm = landmarks[0]

        if (thumbTip && indexTip && palm) {
          // Pinch detection
          const distance = Math.sqrt(
            Math.pow(thumbTip.x - indexTip.x, 2) + Math.pow(thumbTip.y - indexTip.y, 2)
          )

          const wasPinching = isPinching.value
          isPinching.value = distance < 0.05
          
          const roundedIndex = Math.round(activeIndex.value)
          const currentLink = displayLinks.value[roundedIndex]
          const isTargetInRange = Math.abs(activeIndex.value - roundedIndex) < 0.4 && currentLink
          
          // 悬浮（捏合）逻辑：如果捏合且在卡片范围内，则翻转
          if (isPinching.value) {
             if (isTargetInRange) {
                 revealedId.value = currentLink.id
             }
          } else {
             // 如果不再捏合（松开）
             // 1. 如果是刚松开且在范围内（即将触发点击），暂不重置，交给 Select Logic
             // 2. 如果已选中（正在破碎），不重置
             // 3. 其他情况（移动中、松开但不在范围内），重置翻转
             if (wasPinching && isTargetInRange) {
                 // Do nothing, wait for Select Logic
             } else if (!selectedId.value) {
                 revealedId.value = null
             }
          }
          
          // Movement Logic
          const rawPalmX = 1 - palm.x 
          // 应用防抖平滑
          const currentPalmX = smoothHandPosition(rawPalmX)

          if (lastPalmX !== -1 && !isPinching.value) {
            const delta = currentPalmX - lastPalmX
            // 增加阈值防抖 (Dead zone)
            if (Math.abs(delta) > 0.001) { 
               activeIndex.value -= delta * 4 
    activeIndex.value = Math.max(-0.5, Math.min(displayLinks.value.length - 0.5, activeIndex.value))
            }
          }
          lastPalmX = currentPalmX
          
          // Select Logic (Click)
          if (wasPinching && !isPinching.value) {
            if (isTargetInRange) {
                 activeIndex.value = roundedIndex // 吸附
                 handleSelect(currentLink)
            }
          }
        }
      }
    } else {
        lastPalmX = -1
    }
  }
  animationFrameId = requestAnimationFrame(detectHands)
}

function handleSelect(link: any) {
  // 1. 如果尚未翻开，先翻开（手势操作可能已经翻开了，但鼠标点击可能没有）
  if (revealedId.value !== link.id) {
      revealedId.value = link.id
  }

  // 2. 立即执行选中逻辑（因为现在翻面是在悬浮阶段完成的，点击即确认）
  selectedId.value = link.id
  
  // 播放破碎音效
  const audio = new Audio('/musics/freesound_community-glass-shatter-3-100155.mp3')
  audio.volume = 0.5
  audio.play().catch(e => console.warn('Audio play failed:', e))
  
  setTimeout(() => {
    if (link.url.startsWith('/')) {
      router.push(link.url)
    } else {
      window.open(link.url, '_blank', 'noopener,noreferrer')
      selectedId.value = null
      revealedId.value = null // 重置翻开状态
    }
  }, 1500)
}

watch(
  () => displayLinks.value.length,
  (length, previousLength) => {
    if (length === 0) {
      activeIndex.value = -0.5
      return
    }

    if (!previousLength) {
      activeIndex.value = Math.floor(length / 2)
      return
    }

    activeIndex.value = Math.max(-0.5, Math.min(length - 0.5, activeIndex.value))
  },
  { immediate: true },
)

function getCardStyle(index: number) {
    const radius = 1000 
    const angleStep = 30 
    
    const relativeIndex = index - activeIndex.value
    const theta = relativeIndex * angleStep * (Math.PI / 180)
    
    const x = radius * Math.sin(theta)
    const z = radius * (Math.cos(theta) - 1)
    
    // 移除侧面卡片的 Y 轴旋转，使其始终面向屏幕，仅保留位移带来的近大远小
    const rotateY = 0 

    const distance = Math.abs(relativeIndex)
    const isCenter = Math.round(activeIndex.value) === index
    const isPinchingThis = isPinching.value && isCenter
    
    // 重构暗色模式逻辑：使用 filter 和 opacity 而不是黑色遮罩
    // 侧边卡片变暗、变灰、半透明
    const filter = isCenter 
        ? 'brightness(1.1) contrast(1.1) drop-shadow(0 0 15px rgba(255, 215, 0, 0.3))' 
        : 'brightness(0.5) grayscale(0.8) blur(1px)'
        
    const cardOpacity = isCenter ? 1 : 0.4

    return {
        transform: `
            translateX(${x}px) 
            translateZ(${z}px) 
            rotateY(${rotateY}deg)
            translateY(${isPinchingThis ? '-60px' : '0px'})
        `,
        opacity: cardOpacity,
        filter,
        zIndex: 100 - Math.round(distance * 10),
        pointerEvents: (isCenter ? 'auto' : 'none') as 'auto' | 'none'
    }
}

// 粒子背景
async function initParticleBackground() {
  // 等待 DOM 更新，确保 canvasRef 存在
  await new Promise(resolve => setTimeout(resolve, 100))
  
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  
  const resize = () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }
  resize()
  window.addEventListener('resize', resize)
  
  const particles: any[] = []
  const particleCount = isTarotMode.value ? 120 : 80 // 调整粒子数量
  
  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.5,
      dx: (Math.random() - 0.5) * 0.2,
      dy: (Math.random() - 0.5) * 0.2,
      opacity: Math.random(),
      fadeSpeed: Math.random() * 0.01 + 0.005,
      // 紫色调为主：R: 100-160, G: 50-100, B: 200-255
      color: `rgba(${Math.floor(Math.random() * 60 + 100)}, ${Math.floor(Math.random() * 50 + 50)}, ${Math.floor(Math.random() * 55 + 200)}, 1)`
    })
  }
  
  function animate() {
    if (!isTarotMode.value) return // 退出模式停止动画
    if (!ctx || !canvas) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    // 绘制连线
    if (isTarotMode.value) {
        ctx.strokeStyle = 'rgba(147, 51, 234, 0.1)'
        ctx.lineWidth = 0.5
        
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x
                const dy = particles[i].y - particles[j].y
                const distance = Math.sqrt(dx * dx + dy * dy)
                
                if (distance < 100) { // 连线距离阈值
                    ctx.beginPath()
                    ctx.moveTo(particles[i].x, particles[i].y)
                    ctx.lineTo(particles[j].x, particles[j].y)
                    ctx.stroke()
                }
            }
        }
    }
    
    particles.forEach(p => {
      p.x += p.dx
      p.y += p.dy
      if (p.x < 0 || p.x > canvas.width) p.dx *= -1
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1
      
      // 闪烁效果
      p.opacity += p.fadeSpeed
      if (p.opacity > 1 || p.opacity < 0.1) p.fadeSpeed *= -1
      
      ctx.beginPath()
      // 亮色模式
      ctx.fillStyle = p.color.replace('1)', `${p.opacity})`)
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.shadowBlur = 0
      
      ctx.fill()
    })
    requestAnimationFrame(animate)
  }
  animate()
}

onUnmounted(() => {
  stopCamera()
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
})

onMounted(() => {
  loadGuides()
})
</script>

<template>
  <div class="min-h-screen relative">
    
    <!-- 模式切换按钮 (始终显示) -->
    <div class="fixed bottom-6 right-6 z-[60]">
      <button 
        @click="isTarotMode = !isTarotMode"
        class="
          p-4 rounded-full shadow-2xl backdrop-blur-md transition-all duration-500
          border border-gray-200 dark:border-white/20
          group
        "
        :class="isTarotMode ? 'bg-white/80 dark:bg-[#2a1e3f]/88 hover:bg-gray-50 dark:hover:bg-[#3a2858]' : 'bg-white/80 dark:bg-[#121820]/80 hover:bg-gray-100 dark:hover:bg-[#1a212a]'"
        :title="isTarotMode ? '返回普通视图' : '进入塔罗模式 (Beta)'"
      >
        <LayoutGrid v-if="isTarotMode" class="w-6 h-6 text-gray-700 dark:text-white" />
        <Sparkles v-else class="w-6 h-6 text-purple-600 dark:text-purple-400 group-hover:rotate-12 transition-transform" />
      </button>
    </div>

    <!-- 普通 Grid 视图 -->
    <Transition
      enter-active-class="transition-opacity duration-500"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-300"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="!isTarotMode" class="container mx-auto px-6 py-24 min-h-screen">
        <div class="max-w-4xl mx-auto mb-8 space-y-3">
          <p v-if="guidesLoading" class="rounded-2xl bg-black/5 dark:bg-[#121820]/80 px-4 py-3 text-sm text-muted">
            正在同步 GUIDE 列表...
          </p>

          <p v-if="guidesError" class="rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-600 dark:text-amber-400">
            {{ guidesError }}。当前仅展示已发布项目。
          </p>
        </div>

        <div :class="['grid gap-8', gridColsClass]">
          <NavCard
            v-for="(link, index) in displayLinks"
            :key="link.id"
            :nav-link="link"
            :index="index"
            class="w-full md:w-auto"
          />
        </div>

        <div v-if="displayLinks.length === 0" class="text-center py-20">
          <p class="text-gray-400 dark:text-gray-300 font-serif text-lg">暂无导航项</p>
        </div>
      </div>
    </Transition>

    <!-- 塔罗牌 3D 视图 -->
    <Transition
      enter-active-class="transition-opacity duration-700"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-300"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="isTarotMode" class="fixed inset-0 pt-20 overflow-hidden font-sans tracking-wide z-40 transition-colors duration-500
            bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-[#2e1065] via-[#0f172a] to-black">
        
        <div v-if="isModelLoading" class="absolute inset-0 z-[60] flex items-center justify-center bg-transparent backdrop-blur-sm">
          <div class="flex flex-col items-center gap-3 p-6 rounded-2xl bg-transparent shadow-xl border border-white/10">
            <div class="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
            <span class="text-sm font-medium text-gray-200">Loading Vision Model...</span>
          </div>
        </div>

        <canvas ref="canvasRef" class="absolute inset-0 z-0 pointer-events-none opacity-60 mix-blend-screen"></canvas>

        <!-- 摄像头预览 -->
        <div class="absolute right-6 bottom-24 z-50 flex flex-col items-end gap-2">
            <div class="bg-gray-900/60 backdrop-blur-md border border-white/20 p-2 rounded-lg text-xs text-white mb-2 max-w-[200px] text-right shadow-lg">
                 <span v-if="!hasCameraPermission">请允许摄像头权限以体验手势交互</span>
                 <span v-else>手势控制: 左右移动手掌切换 · 捏合手指悬浮 · 松开确认</span>
            </div>

            <div class="relative w-40 h-32 border border-white/10 rounded-xl overflow-hidden shadow-2xl transition-all duration-300 group hover:scale-105 hover:border-purple-500/50 bg-transparent">
                <video 
                    ref="videoRef" 
                    class="w-full h-full object-cover transition-transform duration-500 bg-transparent"
                    :style="{ transform: `rotate(${cameraRotation}deg) scaleX(-1)` }" 
                    muted 
                    playsinline
                ></video>
                
                <div class="absolute top-2 left-2">
                     <div class="w-2 h-2 rounded-full shadow-[0_0_8px_rgba(74,222,128,0.8)] transition-colors duration-300" 
                          :class="isPinching ? 'bg-indigo-400 shadow-indigo-400 animate-pulse' : 'bg-emerald-400'"></div>
                </div>

                <button 
                    @click="rotateCamera"
                    class="absolute top-2 right-2 p-1 rounded-full bg-black/50 hover:bg-black/65 text-white/80 transition-all opacity-0 group-hover:opacity-100"
                    title="旋转摄像头"
                >
                    <RotateCw class="w-3 h-3" />
                </button>
            </div>
        </div>
        
        <!-- 3D 舞台 -->
        <div class="relative z-10 w-full h-[70vh] flex items-center justify-center perspective-[1200px]">
          <div class="relative w-full h-full flex items-center justify-center transform-style-3d">
            <div 
              v-for="(link, index) in displayLinks" 
              :key="link.id"
              class="absolute w-72 h-[420px] rounded-xl shadow-2xl overflow-hidden transition-all duration-500 ease-out will-change-transform
                     backdrop-blur-md
                     border border-yellow-500/20
                     group"
              :class="[
                selectedId === link.id ? 'animate-shatter pointer-events-none' : 'cursor-pointer',
                // 当翻转或被选中时，容器背景变为透明，否则显示半透明背景
                revealedId === link.id || selectedId === link.id ? 'bg-transparent' : 'bg-gray-900/40'
              ]"
              :style="getCardStyle(index)"
              @mouseenter="() => { 
                if (!isPinching) revealedId = link.id 
              }"
              @mouseleave="() => { 
                if (!isPinching && !selectedId) revealedId = null 
              }"
              @click="() => { activeIndex = index; if(Math.round(activeIndex) === index) handleSelect(link); }"
            >
              <!-- 3D Card Inner Wrapper -->
              <div 
                class="relative w-full h-full transition-transform duration-700 transform-style-3d"
                :style="{ transform: revealedId === link.id ? 'rotateY(180deg)' : 'rotateY(0deg)' }"
              >
                  <!-- Back Face (Geometric Pattern + Text) - Default View -->
                  <div class="absolute inset-0 backface-hidden w-full h-full rounded-xl overflow-hidden
                              bg-[#1a1a1a] backdrop-blur-md
                              border-2 border-yellow-600/60 shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]">
                      
                      <!-- Inner Border Frame -->
                      <div class="absolute inset-3 border border-yellow-500/30 rounded-lg pointer-events-none z-10"></div>
                      <div class="absolute inset-4 border border-yellow-500/10 rounded-lg pointer-events-none z-10"></div>

                      <!-- Medieval Texture Background -->
                      <div class="absolute inset-0 z-0 opacity-30 pointer-events-none mix-blend-overlay"
                           style="background-image: url('https://www.transparenttextures.com/patterns/stardust.png');">
                      </div>

                      <!-- Top Decoration: Moon/Sun -->
                      <div class="absolute top-8 left-0 right-0 flex justify-center z-10">
                          <div class="relative w-12 h-6 overflow-hidden">
                              <div class="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-12 border-2 border-yellow-500/40 rounded-full"></div>
                          </div>
                      </div>

                      <!-- Center Symbol: Medieval Rosette -->
                      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 flex items-center justify-center z-10">
                          <!-- Outer Ring -->
                          <div class="absolute w-40 h-40 border border-yellow-500/20 rounded-full"></div>
                          <div class="absolute w-36 h-36 border border-yellow-500/10 rounded-full rotate-45"></div>
                          
                          <!-- Geometric Star -->
                          <div class="absolute w-24 h-24 border border-yellow-500/30 rotate-45"></div>
                          <div class="absolute w-24 h-24 border border-yellow-500/30"></div>
                          
                          <!-- Center Eye -->
                          <div class="absolute w-8 h-8 bg-yellow-500/10 rounded-full border border-yellow-400/50 flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                              <div class="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                          </div>
                          
                          <!-- Rays -->
                          <div class="absolute w-full h-[1px] bg-yellow-500/10 rotate-0"></div>
                          <div class="absolute w-full h-[1px] bg-yellow-500/10 rotate-45"></div>
                          <div class="absolute w-full h-[1px] bg-yellow-500/10 rotate-90"></div>
                          <div class="absolute w-full h-[1px] bg-yellow-500/10 rotate-135"></div>
                      </div>

                      <!-- Content Overlay -->
                      <div class="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none">
                           <h3 class="text-3xl font-serif text-yellow-100/90 tracking-[0.2em] font-bold drop-shadow-md mb-2 text-center" style="text-shadow: 0 2px 4px rgba(0,0,0,0.8);">{{ link.title }}</h3>
                           <div class="w-12 h-[1px] bg-gradient-to-r from-transparent via-yellow-500/60 to-transparent mb-2"></div>
                           <p class="text-[10px] text-yellow-500/60 font-serif tracking-[0.3em] uppercase">{{ link.subtitle }}</p>
                      </div>

                      <!-- Bottom Decoration: Inverted Moon -->
                      <div class="absolute bottom-8 left-0 right-0 flex justify-center z-10">
                          <div class="relative w-12 h-6 overflow-hidden rotate-180">
                              <div class="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-12 border-2 border-yellow-500/40 rounded-full"></div>
                          </div>
                      </div>
                      
                      <!-- Corner Ornaments -->
                      <div class="absolute top-2 left-2 w-2 h-2 bg-yellow-500/40 rounded-full"></div>
                      <div class="absolute top-2 right-2 w-2 h-2 bg-yellow-500/40 rounded-full"></div>
                      <div class="absolute bottom-2 left-2 w-2 h-2 bg-yellow-500/40 rounded-full"></div>
                      <div class="absolute bottom-2 right-2 w-2 h-2 bg-yellow-500/40 rounded-full"></div>

                      <!-- Bottom Text -->
                      <div class="absolute bottom-4 left-0 right-0 text-center text-[8px] tracking-[0.4em] text-yellow-600/30 font-serif z-10">FARAMITA TAROT</div>
                  </div>

                  <!-- Front Face (Full Logo Image) - Rotated 180 -->
                  <div class="absolute inset-0 backface-hidden w-full h-full rounded-xl overflow-hidden bg-black flex items-center justify-center
                              border border-yellow-500/50 shadow-[0_0_30px_rgba(255,215,0,0.2)]"
                       style="transform: rotateY(180deg);">
                      <img 
                        v-if="link.iconPath && !imageErrors[link.id]"
                        :src="link.iconPath" 
                        class="w-full h-full object-cover transition-all duration-700 filter brightness-110"
                        @error="handleImageError(link.id)"
                      />
                      <div v-else class="text-6xl text-yellow-500 font-serif">
                          {{ link.title[0] }}
                      </div>
                  </div>
              </div>
              
              <!-- Shatter Effect Container (Outside of flip wrapper to avoid rotation issues during shatter?) -->
              <!-- Actually, shatter applies to the whole card container, so it works fine. -->
              
              <div v-if="selectedId === link.id" class="absolute inset-0 z-50 flex flex-wrap pointer-events-none">
                  <div v-for="n in 16" :key="n" 
                       class="w-1/4 h-1/4 bg-gray-100 dark:bg-gray-800 animate-piece border border-gray-200 dark:border-white/10" 
                       :style="{ 
                         animationDelay: `${Math.random() * 0.2}s`,
                         animationDuration: `${0.8 + Math.random() * 0.4}s`,
                         '--dx': `${(Math.random() - 0.5) * 400}px`,
                         '--dy': `${-200 - Math.random() * 300}px`,
                         '--rot': `${(Math.random() - 0.5) * 720}deg`
                       } as any">
                  </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 底部标题 -->
        <div class="absolute bottom-12 left-0 right-0 text-center z-10 pointer-events-none">
           <h1 class="text-3xl md:text-4xl font-serif bg-clip-text text-transparent bg-gradient-to-r from-gray-600 via-gray-900 to-gray-600 dark:from-gray-400 dark:via-white dark:to-gray-400 opacity-90 tracking-widest drop-shadow-2xl">
             FARAMITA
           </h1>
           <p class="text-xs text-gray-500 dark:text-gray-300 mt-2 tracking-[0.3em]">彼岸 · 导航</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.container { max-width: 1280px; }

@media (max-width: 768px) {
  .grid > * { width: 90%; margin: 0 auto; }
}

.perspective-\[1200px\] {
  perspective: 1200px;
}
.transform-style-3d {
  transform-style: preserve-3d;
}

.backface-hidden {
  backface-visibility: hidden;
}

@keyframes shatter {
  0% { transform: scale(1) translateY(-60px); opacity: 1; filter: brightness(2); }
  100% { transform: scale(1.5) translateY(-200px); opacity: 0; filter: brightness(3); }
}

.animate-shatter {
  animation: shatter 1.2s forwards cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes piece {
  0% { transform: translate(0, 0) rotate(0) scale(1); opacity: 1; }
  100% { 
    transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(0); 
    opacity: 0; 
  }
}

.animate-piece {
  animation: piece forwards ease-out;
}
</style>
