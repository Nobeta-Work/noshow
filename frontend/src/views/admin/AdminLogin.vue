<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/types/api'
import { useAuthStore } from '@/stores/auth'
import { getAuthConfig } from '@/api/auth'
import { buildUrl } from '@/api/http'
import { adminDestination, denied, resolveAdminLogin, saveDestination, takeDestination, unavailable } from '@/router/adminLogin'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const username = ref('')
const password = ref('')
const errorMessage = ref('')
const phase = ref<'loading' | 'local' | 'error'>('loading')
let destination = '/admin/guides'
let attempt = 0
// Stop a late SSO response before the next view finishes lazy-loading.
function cancelAttempt() { attempt++ }
onBeforeRouteLeave(cancelAttempt)
onBeforeRouteUpdate(cancelAttempt)
onUnmounted(cancelAttempt)

async function start(retry = false) {
  const current = ++attempt
  const query = route.query
  const completed = query.sso === 'complete'
  if (!retry) {
    const saved = completed || query.error ? takeDestination() : null
    destination = adminDestination(router, query.redirect ?? saved)
    username.value = ''
    password.value = ''
  }
  phase.value = 'loading'
  errorMessage.value = ''
  try {
    const step = await resolveAdminLogin(
      retry ? {} : query,
      () => auth.fetchMe(retry || completed || !query.redirect),
      getAuthConfig,
    )
    if (current !== attempt) return
    switch (step.type) {
      case 'resume':
        await router.replace(destination)
        return
      case 'sso':
        saveDestination(destination)
        window.location.replace(buildUrl(step.url))
        return
      case 'local':
        phase.value = 'local'
        return
      case 'error':
        phase.value = 'error'
        errorMessage.value = step.message
    }
  } catch (error) {
    if (current !== attempt) return
    phase.value = 'error'
    errorMessage.value = error instanceof ApiError && error.status === 403 ? denied : unavailable
  }
}

// Vue Router reuses this view when a new admin entry replaces a failed callback.
watch(() => route.fullPath, () => {
  if (route.name === 'admin-login') void start()
  else attempt++
}, { immediate: true })

async function handleSubmit() {
  const current = attempt
  errorMessage.value = ''
  try {
    await auth.login({ username: username.value.trim(), password: password.value })
    if (current === attempt) await router.replace(destination)
  } catch (error) {
    if (current !== attempt) return
    errorMessage.value = error instanceof ApiError ? error.message : '登录失败，请稍后再试'
  }
}
</script>

<template>
  <section class="login-view">
    <p v-if="phase === 'loading'" class="adm-muted" role="status">正在恢复管理会话…</p>
    <div v-else class="login-panel">
      <h1><i class="adm-star" aria-hidden="true" />管理员登录</h1>
      <form v-if="phase === 'local'" @submit.prevent="handleSubmit">
        <label class="adm-field">
          账号
          <input v-model="username" type="text" autocomplete="username" class="adm-input" placeholder="管理员账号" required />
        </label>
        <label class="adm-field">
          密码
          <input v-model="password" type="password" autocomplete="current-password" class="adm-input" placeholder="请输入密码" required />
        </label>
        <button type="submit" class="adm-primary" :disabled="auth.loginLoading">
          {{ auth.loginLoading ? '登录中…' : '登录' }}
        </button>
      </form>
      <p v-if="errorMessage" role="alert" class="adm-error">{{ errorMessage }}</p>
      <div v-if="phase === 'error'" class="adm-actions">
        <button type="button" class="adm-primary" @click="start(true)">重新尝试</button>
        <RouterLink to="/" class="adm-button">返回首页</RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.login-view {
  min-height: calc(100svh - var(--header) - 56px);
  display: grid;
  place-items: center;
  padding: 36px 24px;
}
.login-panel { width: min(100%, 360px); min-width: 0; }
h1 {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 30px;
  font: 600 30px/1.35 var(--song);
  letter-spacing: .08em;
  color: var(--ivory);
}
h1 i { font-size: 18px; }
form { display: grid; gap: 20px; }
.adm-actions { margin-top: 24px; }
</style>
