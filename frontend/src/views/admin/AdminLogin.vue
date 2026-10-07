<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/types/api'
import { useAuthStore } from '@/stores/auth'
import { getAuthConfig } from '@/api/auth'
import { buildUrl } from '@/api/http'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const errorMessage = ref('')
const loading = ref(true)
const ssoEnabled = ref(false)
const loginUrl = ref('')

onMounted(async () => {
  try {
    const config = await getAuthConfig()
    ssoEnabled.value = config.ssoEnabled
    loginUrl.value = buildUrl(config.loginUrl)
    if (route.query.error) {
      errorMessage.value = route.query.error === 'access_denied'
        ? '此账号没有 NoShow 管理权限，请联系管理员绑定账号。'
        : 'Para Auth 登录失败，请重试。'
    }
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '登录配置加载失败，请刷新后重试'
  } finally {
    loading.value = false
  }
})

async function handleSubmit() {
  errorMessage.value = ''

  try {
    await authStore.login({
      username: username.value.trim(),
      password: password.value,
    })

    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/admin/')
      ? route.query.redirect : '/admin/guides'
    await router.push(redirect)
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '登录失败，请稍后再试'
  }
}
</script>

<template>
  <section class="min-h-[calc(100vh-81px)] flex items-center justify-center px-6 py-12">
    <div class="surface-panel w-full max-w-md rounded-[2rem] p-8 md:p-10 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.18)]">
      <h1 class="font-heading text-3xl text-gray-900 dark:text-white mb-8">管理员登录</h1>

      <p v-if="loading" class="text-sm text-muted">正在加载登录方式...</p>
      <div v-else-if="ssoEnabled" class="grid gap-5">
        <p class="text-sm text-muted">使用 Para Auth 账号登录。仅已绑定的管理员可以访问管理页面。</p>
        <a :href="loginUrl" class="surface-button-primary px-6 py-3 text-sm font-medium">使用 Para Auth 登录</a>
      </div>

      <form v-else-if="loginUrl" class="grid gap-5" @submit.prevent="handleSubmit">
        <label class="grid gap-2">
          <span class="text-sm text-gray-700 dark:text-gray-200">账号</span>
          <input v-model="username" type="text" autocomplete="username" class="surface-input" placeholder="管理员账号" />
        </label>

        <label class="grid gap-2">
          <span class="text-sm text-gray-700 dark:text-gray-200">密码</span>
          <input v-model="password" type="password" autocomplete="current-password" class="surface-input" placeholder="请输入密码" />
        </label>

        <button type="submit" class="surface-button-primary mt-2 px-6 py-3 text-sm font-medium" :disabled="authStore.loginLoading">
          {{ authStore.loginLoading ? '登录中...' : '登录' }}
        </button>
      </form>
      <p v-if="errorMessage" class="mt-5 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">{{ errorMessage }}</p>
    </div>
  </section>
</template>
