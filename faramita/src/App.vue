<!--
  App.vue
  应用根组件
  提供主题上下文和全局布局
-->
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from '@/layouts/AdminLayout.vue'
import PublicLayout from '@/layouts/PublicLayout.vue'

const route = useRoute()

const currentLayout = computed(() => (route.meta.layout === 'admin' ? AdminLayout : PublicLayout))
</script>

<template>
  <div
    :class="[
      'faramita-app',
      'min-h-screen',
      'transition-colors theme-transition-colors',
      'bg-[#F8F9FA] dark:bg-[#09090b]',
      'text-[#1D1D1F] dark:text-[#E8E8E8]'
    ]"
  >
    <!-- 全局背景光效（仅暗色模式显示） -->
    <div class="fixed inset-0 pointer-events-none overflow-hidden">
      <div class="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/5 dark:bg-indigo-500/10 rounded-full blur-[120px] transition-opacity duration-1000 opacity-0 dark:opacity-100"></div>
      <div class="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-fuchsia-500/5 dark:bg-fuchsia-500/10 rounded-full blur-[120px] transition-opacity duration-1000 opacity-0 dark:opacity-100"></div>
    </div>

    <component :is="currentLayout" class="relative z-10">
      <RouterView />
    </component>
  </div>
</template>

<style scoped>
/* 全局样式在 main.ts 中定义 */
</style>
