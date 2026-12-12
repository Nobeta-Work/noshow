import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as authApi from '@/api/auth'
import { ApiError } from '@/types/api'
import type { CurrentAdmin, LoginPayload } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref<CurrentAdmin | null>(null)
  const meLoaded = ref(false)
  const loginLoading = ref(false)
  const logoutLoading = ref(false)
  const isAuthenticated = computed(() => currentUser.value !== null)
  let probe: Promise<CurrentAdmin | null> | undefined

  function fetchMe(force = false): Promise<CurrentAdmin | null> {
    if (probe) return probe
    if (meLoaded.value && !force) return Promise.resolve(currentUser.value)

    // A completed sign-in or sign-out invalidates an older session check.
    function ensureCurrent() {
      if (probe !== pending) throw new DOMException('Session changed', 'AbortError')
    }

    const pending: Promise<CurrentAdmin | null> = authApi.getCurrentAdmin()
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) return null
        ensureCurrent()
        meLoaded.value = false
        if (error instanceof ApiError && error.status === 403) currentUser.value = null
        throw error
      })
      .then((admin) => {
        ensureCurrent()
        currentUser.value = admin
        meLoaded.value = true
        return admin
      })
      .finally(() => {
        if (probe === pending) probe = undefined
      })
    probe = pending
    return pending
  }

  async function login(payload: LoginPayload) {
    loginLoading.value = true
    try {
      const user = await authApi.login(payload)
      probe = undefined
      currentUser.value = user
      meLoaded.value = true
      return user
    } finally {
      loginLoading.value = false
    }
  }

  async function logout() {
    logoutLoading.value = true
    try {
      await authApi.logout()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      // A stale CSRF token alone does not prove that the session was closed.
      if (error.status === 403) {
        if (await fetchMe(true)) throw error
      } else if (error.status !== 401) throw error
    } finally {
      logoutLoading.value = false
    }
    probe = undefined
    currentUser.value = null
    meLoaded.value = true
  }

  return {
    currentUser,
    meLoaded,
    loginLoading,
    logoutLoading,
    isAuthenticated,
    fetchMe,
    login,
    logout,
  }
})
