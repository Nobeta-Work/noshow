import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as authApi from '@/api/auth'
import { ApiError } from '@/types/api'
import type { CurrentAdmin, LoginPayload } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref<CurrentAdmin | null>(null)
  const meLoaded = ref(false)
  const loginLoading = ref(false)

  const isAuthenticated = computed(() => currentUser.value !== null)

  async function fetchMe(force = false) {
    if (meLoaded.value && !force) {
      return currentUser.value
    }

    try {
      currentUser.value = await authApi.getCurrentAdmin()
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        currentUser.value = null
      } else {
        throw error
      }
    } finally {
      meLoaded.value = true
    }

    return currentUser.value
  }

  async function login(payload: LoginPayload) {
    loginLoading.value = true
    try {
      currentUser.value = await authApi.login(payload)
      meLoaded.value = true
      return currentUser.value
    } finally {
      loginLoading.value = false
    }
  }

  async function logout() {
    try {
      await authApi.logout()
    } finally {
      currentUser.value = null
      meLoaded.value = true
    }
  }

  return {
    currentUser,
    meLoaded,
    loginLoading,
    isAuthenticated,
    fetchMe,
    login,
    logout,
  }
})
