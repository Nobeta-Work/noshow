<!--
  App.vue
  应用根组件
  提供全局布局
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
  <div class="faramita-app min-h-screen transition-colors bg-[var(--bg-primary)] text-[var(--text-primary)]">
    <div class="fixed inset-0 pointer-events-none overflow-hidden">
      <div class="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] opacity-0 transition-opacity duration-1000 dark:opacity-100 bg-indigo-500/10"></div>
      <div class="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[120px] opacity-0 transition-opacity duration-1000 dark:opacity-100 bg-sky-500/10"></div>
    </div>

    <component :is="currentLayout" class="relative z-10">
      <RouterView />
    </component>
  </div>
</template>

<style scoped>
/* 全局样式在 main.ts 中定义 */
</style>
