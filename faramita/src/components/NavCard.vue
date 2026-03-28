<!--
  NavCard 组件
  重新设计：极简列表/卡片风格，侧重排版与留白
-->
<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { NavLink } from '@/config/navConfig'

interface Props {
  navLink: NavLink
  index: number
}

const props = defineProps<Props>()
const router = useRouter()

const handleClick = () => {
  if (props.navLink.url.startsWith('/')) {
    router.push(props.navLink.url)
    return
  }

  window.open(props.navLink.url, '_blank', 'noopener,noreferrer')
}

// 图片加载状态管理
const isImageLoaded = ref(false)
const hasError = ref(false)

const handleImageLoad = () => {
  isImageLoaded.value = true
}

const handleImageError = () => {
  hasError.value = true
  isImageLoaded.value = true // 即使失败也视为加载完成，显示占位符
}
</script>

<template>
  <div 
    class="
      group relative
      flex flex-col md:flex-row items-center md:items-start
      p-8 md:p-10
      rounded-2xl
      bg-white/90 dark:bg-[#0f141b]/72
      border border-transparent hover:border-gray-100 
      dark:hover:border-white/20
      hover:shadow-soft
      dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.05)]
      transition-all duration-500 ease-out
      cursor-pointer
      overflow-hidden
    "
    :style="{ animationDelay: `${index * 100}ms` }"
    @click="handleClick"
  >
    <!-- 图片容器：宽度自适应过渡 -->
    <!-- 加载完成前宽度为 0，完成后展开至 1/3 -->
    <div 
      class="
        relative flex-shrink-0
        transition-all duration-700 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]
        overflow-hidden
        mb-6 md:mb-0
      "
      :class="[
        isImageLoaded && !hasError ? 'w-full md:w-1/3 md:mr-10 opacity-100' : 'w-0 mr-0 opacity-0'
      ]"
    >
      <div 
        class="
          aspect-[4/3] w-full
          rounded-xl
          bg-gray-100 dark:bg-[#121820] 
          flex items-center justify-center 
          overflow-hidden
          transition-transform duration-500 ease-out
          group-hover:scale-[1.02]
          shadow-sm
        "
      >
        <img 
          v-if="navLink.iconPath"
          :src="navLink.iconPath" 
          :alt="navLink.title"
          class="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-300"
          @load="handleImageLoad"
          @error="handleImageError"
        />
        <span v-else class="text-4xl text-gray-300 dark:text-gray-400 font-serif">
          {{ navLink.title[0] }}
        </span>
      </div>
    </div>

    <!-- 文本内容 -->
    <div class="flex-1 text-center md:text-left z-10 min-w-0 transition-all duration-700">
      <h3 class="text-xl md:text-2xl font-serif text-gray-900 dark:text-gray-100 mb-2 smooth-transition group-hover:text-black dark:group-hover:text-white">
        {{ navLink.title }}
      </h3>
      
      <p class="text-xs font-sans font-medium tracking-widest uppercase text-gray-400 dark:text-gray-300 mb-4 smooth-transition">
        {{ navLink.subtitle }}
      </p>
      
      <p class="text-sm font-sans text-gray-500 dark:text-gray-300 leading-relaxed max-w-md mx-auto md:mx-0 smooth-transition group-hover:text-gray-700 dark:group-hover:text-white">
        {{ navLink.description }}
      </p>
    </div>

    <!-- 隐藏的预加载图片（用于触发加载事件，防止 v-if 导致未加载时不渲染） -->
    <!-- 如果 navLink.iconPath 存在，我们需要确保它被请求 -->
    <img 
      v-if="navLink.iconPath && !isImageLoaded"
      :src="navLink.iconPath"
      class="hidden"
      @load="handleImageLoad"
      @error="handleImageError"
    />

    <!-- 装饰性箭头 -->
    <div 
      class="
        absolute top-8 right-8 
        opacity-0 -translate-x-4
        group-hover:opacity-100 group-hover:translate-x-0
        transition-all duration-500 ease-out
        text-gray-300 dark:text-gray-400
        hidden md:block
      "
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>
    </div>
  </div>
</template>
