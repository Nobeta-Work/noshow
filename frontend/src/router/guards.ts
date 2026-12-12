import type { Router } from 'vue-router'
import { setAdminAuthFailureHandler } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { pinia } from '@/stores/pinia'
import { ApiError } from '@/types/api'

function loginRoute(redirect: string, error?: unknown) {
  const reason = error instanceof ApiError && error.status === 403
    ? 'access_denied'
    : error ? 'session_unavailable' : undefined
  return { name: 'admin-login', query: { redirect, error: reason } }
}

export function setupRouterGuards(router: Router) {
  const auth = useAuthStore(pinia)
  router.beforeEach(async (to, from) => {
    if (!to.meta.requiresAuth) return true

    try {
      // Login just checked /me or created a local session. Other admin entries
      // must not rely on a previous successful probe after a period of inactivity.
      const admin = await auth.fetchMe(from.name !== 'admin-login')
      return admin ? true : loginRoute(to.fullPath)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      return loginRoute(to.fullPath, error)
    }
  })

  let checking = false
  setAdminAuthFailureHandler(async () => {
    const page = router.currentRoute.value
    if (checking || !page.meta.requiresAuth || auth.logoutLoading || !auth.isAuthenticated) return
    checking = true
    try {
      // A 403 may be a permission check or a CSRF failure. Restore only if
      // the administrator session is actually missing. Never replay the write.
      const admin = await auth.fetchMe(true)
      if (!admin && router.currentRoute.value === page && !auth.logoutLoading) {
        await router.replace(loginRoute(page.fullPath))
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 403 &&
          router.currentRoute.value === page && !auth.logoutLoading) {
        await router.replace(loginRoute(page.fullPath, error))
      }
    } finally {
      checking = false
    }
  })
}
