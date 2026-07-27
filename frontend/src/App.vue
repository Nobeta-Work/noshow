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
  <div class="nobeta-app min-h-screen transition-colors bg-[var(--bg-primary)] text-[var(--text-primary)]">
    <component :is="currentLayout">
      <RouterView />
    </component>
  </div>
</template>

<style scoped>
/* 全局样式在 main.ts 中定义 */
</style>
