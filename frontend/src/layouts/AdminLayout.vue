<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import ThemeToggle from '@/components/ThemeToggle.vue'

const router = useRouter()
const authStore = useAuthStore()

const isAuthenticated = computed(() => authStore.isAuthenticated)
const displayName = computed(() => authStore.currentUser?.displayName ?? authStore.currentUser?.username ?? 'Admin')

async function handleLogout() {
  await authStore.logout()
  await router.push({ name: 'admin-login' })
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header class="app-section-header sticky top-0 z-50 backdrop-blur-xl">
      <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <div class="flex items-center gap-6 md:gap-8">
          <RouterLink to="/" class="group cursor-pointer block">
            <h1 class="text-xl md:text-2xl font-heading font-medium tracking-wide flex items-center gap-2">
              <span class="text-gray-900 dark:text-white smooth-transition">Nobeta</span>
              <span class="text-gray-300 dark:text-white/40 text-lg md:text-xl font-light pb-1 smooth-transition">|</span>
              <span class="text-gray-500 dark:text-gray-300 text-base md:text-lg smooth-transition font-sans font-light tracking-widest">彼岸</span>
            </h1>
          </RouterLink>

          <nav class="hidden md:flex items-center gap-4 text-sm font-medium text-gray-500 dark:text-gray-400 font-sans">
            <RouterLink to="/" class="hover:text-gray-900 dark:hover:text-white transition-colors">首页</RouterLink>
            <RouterLink to="/admin/guides" class="hover:text-gray-900 dark:hover:text-white transition-colors">GUIDE</RouterLink>
            <RouterLink to="/admin/files" class="hover:text-gray-900 dark:hover:text-white transition-colors">文件</RouterLink>
            <RouterLink to="/admin/images" class="hover:text-gray-900 dark:hover:text-white transition-colors">图片</RouterLink>
          </nav>
        </div>

        <div class="flex items-center gap-3">
          <span v-if="isAuthenticated" class="hidden md:inline text-sm text-muted">
            {{ displayName }}
          </span>

          <ThemeToggle />

          <button
            v-if="isAuthenticated"
            type="button"
            class="surface-button-primary gap-2 px-4 py-2 text-sm"
            @click="handleLogout"
          >
            <LogOut class="w-4 h-4" />
            <span>退出</span>
          </button>
        </div>
      </div>
    </header>

    <main class="flex-1">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.app-section-header {
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-glass);
  transition: color 350ms ease, border-color 350ms ease, background 350ms ease;
}
</style>
