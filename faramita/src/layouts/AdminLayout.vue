<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut, Moon, Sun } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/composables/useTheme'

const router = useRouter()
const authStore = useAuthStore()
const { isDark, toggleTheme } = useTheme()

const isAuthenticated = computed(() => authStore.isAuthenticated)
const displayName = computed(() => authStore.currentUser?.displayName ?? authStore.currentUser?.username ?? 'Admin')

async function handleLogout() {
  await authStore.logout()
  await router.push({ name: 'admin-login' })
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header class="sticky top-0 z-50 border-b border-black/5 dark:border-white/10 bg-white/90 dark:bg-[#080b10]/92 backdrop-blur-xl">
      <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <div class="flex items-center gap-6">
          <RouterLink to="/admin/guides" class="font-heading text-xl text-gray-900 dark:text-white">
            Faramita Admin
          </RouterLink>

          <nav class="hidden md:flex items-center gap-4 text-sm text-theme-muted">
            <RouterLink to="/admin/guides" class="hover:text-gray-900 dark:hover:text-white transition-colors">
              GUIDE 管理
            </RouterLink>
            <RouterLink to="/" class="hover:text-gray-900 dark:hover:text-white transition-colors">
              返回站点
            </RouterLink>
          </nav>
        </div>

        <div class="flex items-center gap-3">
          <span v-if="isAuthenticated" class="hidden md:inline text-sm text-theme-muted">
            {{ displayName }}
          </span>

          <button
            type="button"
            class="surface-button-icon"
            aria-label="Toggle Theme"
            @click="toggleTheme"
          >
            <Sun v-if="!isDark" class="w-4 h-4" />
            <Moon v-else class="w-4 h-4" />
          </button>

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
