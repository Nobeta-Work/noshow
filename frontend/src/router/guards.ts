import { isNavigationFailure, NavigationFailureType, type RouteLocationNormalized, type Router } from 'vue-router'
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
  // A redirect returned by an old guard can supersede a newer navigation.
  // Clicking the current page also cancels a pending entry, but skips beforeEach.
  let destination: RouteLocationNormalized = router.currentRoute.value
  router.afterEach((to, _from, failure) => {
    if (destination === to || isNavigationFailure(failure, NavigationFailureType.duplicated)) {
      destination = router.currentRoute.value
    }
  })
  router.onError((_error, to) => {
    if (destination === to) destination = router.currentRoute.value
  })
  router.beforeEach(async (to, from) => {
    destination = to
    if (!to.meta.requiresAuth) return true

    try {
      // Login just checked /me or created a local session. Other admin entries
      // must not rely on a previous successful probe after a period of inactivity.
      const admin = await auth.fetchMe(from.name !== 'admin-login')
      return admin || destination !== to ? true : loginRoute(to.fullPath)
    } catch (error) {
      if (destination !== to) return true
      if (error instanceof DOMException && error.name === 'AbortError') return false
      return loginRoute(to.fullPath, error)
    }
  })

  let checking = false
  setAdminAuthFailureHandler(async () => {
    const page = router.currentRoute.value
    if (checking || destination !== page || !page.meta.requiresAuth || auth.logoutLoading || !auth.isAuthenticated) return
    const stillHere = () => destination === page && router.currentRoute.value === page && !auth.logoutLoading
    checking = true
    try {
      // A 403 may be a permission check or a CSRF failure. Restore only if
      // the administrator session is actually missing. Never replay the write.
      const admin = await auth.fetchMe(true)
      if (!admin && stillHere()) {
        await router.replace(loginRoute(page.fullPath))
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 403 && stillHere()) {
        await router.replace(loginRoute(page.fullPath, error))
      }
    } finally {
      checking = false
    }
  })
}
