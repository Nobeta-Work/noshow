<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { ArrowLeft, Check, Github, Mail } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import PortalBrand from '@/components/PortalBrand.vue'

const route = useRoute()
const router = useRouter()

const email = 'qw1450975458@163.com'
const copied = ref(false)
let copyTimer: number | undefined
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(email)
    copied.value = true
    window.clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => { copied.value = false }, 1800)
  } catch {
    window.prompt('复制邮箱地址', email)
  }
}

function onKey(event: KeyboardEvent) {
  if (route.name === 'guide-project' && event.key === 'Escape' && !event.defaultPrevented) {
    void router.push({ name: 'home' })
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  window.clearTimeout(copyTimer)
})
</script>

<template>
  <header class="portal-header" :class="{ 'over-tree': route.name === 'home' }">
    <PortalBrand />
    <nav aria-label="主导航">
      <RouterLink to="/" :class="{ current: route.name === 'guide-project' }">首页</RouterLink>
      <RouterLink to="/gallery">画廊</RouterLink>
      <RouterLink to="/admin">管理</RouterLink>
    </nav>
    <div id="portal-tools">
      <template v-if="route.name === 'home'">
        <a href="https://github.com/Nobeta-Work" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Github :size="20" /></a>
        <button :aria-label="copied ? '邮箱地址已复制' : '复制 Nobeta 邮箱地址'" :title="copied ? '已复制' : '复制邮箱'" @click="copyEmail">
          <Check v-if="copied" :size="20" /><Mail v-else :size="20" />
        </button>
      </template>
      <RouterLink v-if="route.name === 'guide-project'" to="/" aria-label="返回星环">
        <ArrowLeft :size="19" /><span>返回星环</span>
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
.portal-header {
  position: sticky;
  top: 0;
  z-index: 12;
  height: var(--header);
  padding-inline: var(--inset);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  background: #060e1df2;
  backdrop-filter: blur(16px);
}
.over-tree { position: absolute; inset: 0 0 auto; background: transparent; backdrop-filter: none }
.portal-header::after {
  content: "";
  position: absolute;
  inset: auto var(--inset) 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, #a3bcda55 9%, #fbe2a858 50%, #a3bcda55 91%, transparent);
}
.portal-header > a { justify-self: start }
nav { display: flex; gap: clamp(20px, 3.1vw, 48px); height: 100% }
nav a { position: relative; display: grid; place-items: center; font-size: 16px; letter-spacing: .13em; color: #bec8e3 }
nav a:is(:hover,.current,.router-link-exact-active), #portal-tools :is(a,button):hover { color: var(--gold); text-shadow: 0 0 14px #ffcd7845 }
nav a:is(.current,.router-link-exact-active)::before {
  content: "";
  position: absolute;
  bottom: -5px;
  width: 64px;
  height: 28px;
  background: radial-gradient(ellipse, #ffd38452, transparent 68%);
  pointer-events: none;
}
nav a:is(.current,.router-link-exact-active)::after {
  content: "";
  position: absolute;
  bottom: 3px;
  width: 15px;
  height: 15px;
  background: var(--gold);
  clip-path: var(--star);
}
#portal-tools { justify-self: end; display: flex; align-items: center; gap: 13px }
#portal-tools :is(a,button) { min-height: 40px; min-width: 32px; display: flex; align-items: center; justify-content: center; gap: 9px; font-size: 14px; letter-spacing: .055em; color: #ced9f3 }
#portal-tools svg { stroke-width: 1.6 }
@media (max-width: 820px) {
  nav a { font-size: 14px }
  nav { gap: clamp(12px, 4vw, 25px) }
  #portal-tools { gap: 3px }
}
@media (max-width: 620px) {
  .portal-header { display: flex; justify-content: space-between }
  #portal-tools a span { display: none }
  nav a { font-size: 14px; letter-spacing: .045em }
}
</style>
