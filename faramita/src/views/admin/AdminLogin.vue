<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/types/api'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const errorMessage = ref('')

async function handleSubmit() {
  errorMessage.value = ''

  try {
    await authStore.login({
      username: username.value.trim(),
      password: password.value,
    })

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/admin/guides'
    await router.push(redirect)
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '登录失败，请稍后再试'
  }
}
</script>

<template>
  <section class="min-h-[calc(100vh-81px)] flex items-center justify-center px-6 py-12">
    <div class="surface-panel w-full max-w-md rounded-[2rem] p-8 md:p-10 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.18)]">
      <p class="text-xs uppercase tracking-[0.3em] text-theme-subtle mb-4">Admin Access</p>
      <h1 class="font-heading text-3xl text-gray-900 dark:text-white mb-3">管理员登录</h1>
      <p class="text-sm text-theme-muted mb-8">使用管理员账号登录后，即可创建和维护 GUIDE 项目。</p>

      <form class="grid gap-5" @submit.prevent="handleSubmit">
        <label class="grid gap-2">
          <span class="text-sm text-gray-700 dark:text-gray-200">账号</span>
          <input v-model="username" type="text" autocomplete="username" class="surface-input" placeholder="管理员账号" />
        </label>

        <label class="grid gap-2">
          <span class="text-sm text-gray-700 dark:text-gray-200">密码</span>
          <input v-model="password" type="password" autocomplete="current-password" class="surface-input" placeholder="请输入密码" />
        </label>

        <p v-if="errorMessage" class="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
          {{ errorMessage }}
        </p>

        <button type="submit" class="surface-button-primary mt-2 px-6 py-3 text-sm font-medium" :disabled="authStore.loginLoading">
          {{ authStore.loginLoading ? '登录中...' : '登录' }}
        </button>
      </form>
    </div>
  </section>
</template>
