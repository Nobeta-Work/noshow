import type { Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { pinia } from '@/stores/pinia'

export function setupRouterGuards(router: Router) {
  router.beforeEach(async (to) => {
    const authStore = useAuthStore(pinia)
    const needsAuthCheck = Boolean(to.meta.requiresAuth || to.meta.guestOnly)

    if (needsAuthCheck && !authStore.meLoaded) {
      try {
        await authStore.fetchMe()
      } catch (error) {
        console.error('Failed to restore auth session:', error)
      }
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return {
        name: 'admin-login',
        query: to.fullPath !== '/admin/login' ? { redirect: to.fullPath } : undefined,
      }
    }

    if (to.meta.guestOnly && authStore.isAuthenticated) {
      return { name: 'admin-guides' }
    }

    return true
  })
}
