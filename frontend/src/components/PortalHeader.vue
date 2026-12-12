<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowLeft, Check, Ellipsis, Github, Mail, X } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import PortalBrand from '@/components/PortalBrand.vue'

const route = useRoute()
const router = useRouter()
const actions = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const expanded = ref(false)
const narrow = matchMedia('(max-width: 760px)')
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

function closeMenu() { expanded.value = false }
function outside(event: Event) {
  if (expanded.value && !actions.value?.contains(event.target as Node)) closeMenu()
}
function afterChoice(event: MouseEvent) {
  if (!expanded.value || !(event.target as Element).closest('button, a')) return
  // The slideshow moves focus to its own dialog on the next tick.
  closeMenu()
  void nextTick(() => {
    if (!document.querySelector('dialog[open]') && actions.value?.contains(document.activeElement)) {
      trigger.value?.focus({ preventScroll: true })
    }
  })
}
function onKey(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return
  if (expanded.value) {
    closeMenu()
    trigger.value?.focus()
  } else if (route.name === 'guide-project') {
    void router.push({ name: 'home' })
  }
}
watch(() => route.fullPath, closeMenu)
onMounted(() => {
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  window.addEventListener('keydown', onKey)
  narrow.addEventListener('change', closeMenu)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
  window.removeEventListener('keydown', onKey)
  narrow.removeEventListener('change', closeMenu)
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
    <div ref="actions" class="actions" :class="{ 'single-action': route.name === 'guide-project' }">
      <button
        ref="trigger" class="toggle" type="button" aria-controls="portal-actions"
        :aria-expanded="expanded" :aria-label="expanded ? '关闭工具菜单' : '打开工具菜单'"
        @click="expanded = !expanded"
      >
        <X v-if="expanded" :size="20" /><Ellipsis v-else :size="22" />
      </button>
      <div id="portal-actions" :class="{ expanded }" @click="afterChoice">
        <template v-if="route.name === 'home'">
          <a href="https://github.com/Nobeta-Work" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <Github :size="20" /><span>GitHub</span>
          </a>
          <button type="button" :aria-label="copied ? '邮箱地址已复制' : '复制 Nobeta 邮箱地址'" :title="copied ? '已复制' : '复制邮箱'" @click="copyEmail">
            <Check v-if="copied" :size="20" /><Mail v-else :size="20" />
            <span>{{ copied ? '已复制邮箱' : '复制邮箱' }}</span>
          </button>
          <span class="sr-only" role="status">{{ copied ? '邮箱地址已复制' : '' }}</span>
        </template>
        <RouterLink v-if="route.name === 'guide-project'" to="/" aria-label="返回星环">
          <ArrowLeft :size="19" /><span>返回星环</span>
        </RouterLink>
        <!-- Always present, including while closed. Route tools are teleported after layout mount. -->
        <div id="portal-tools"></div>
      </div>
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
  pointer-events: none;
}
.portal-header > a { justify-self: start }
nav { display: flex; gap: clamp(20px, 3.1vw, 48px); height: 100% }
nav a { position: relative; display: grid; place-items: center; font-size: 16px; letter-spacing: .13em; color: #bec8e3 }
nav a:is(:hover,.current,.router-link-exact-active), .actions :deep(:is(a,button:enabled):hover) { color: var(--gold); text-shadow: 0 0 14px #ffcd7845 }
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
.actions { position: relative; justify-self: end; color: #ced9f3 }
#portal-actions { display: flex; align-items: center; gap: 13px }
#portal-tools { display: contents }
#portal-actions > :is(a, button), #portal-tools :deep(.sky-switch), .toggle {
  min-height: 40px;
  min-width: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font-size: 14px;
  letter-spacing: .055em;
}
.actions :deep(svg) { flex-shrink: 0; stroke-width: 1.6 }
.actions:not(.single-action) #portal-actions > :is(a,button) span,
#portal-tools :deep(.sky-switch span), .actions .toggle { display: none }
#portal-tools :deep(.sky-switch) { color: var(--gold) }
@media (max-width: 820px) {
  nav a { font-size: 14px }
  nav { gap: clamp(12px, 4vw, 25px) }
  #portal-actions { gap: 3px }
}
@media (max-width: 760px) {
  .actions:not(.single-action) .toggle { display: grid; place-items: center; width: 40px }
  .toggle[aria-expanded=true] { color: var(--gold) }
  .actions:not(.single-action) #portal-actions {
    display: none;
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    width: 182px;
    padding: 8px;
    background: linear-gradient(146deg,#182d4bf7,#081429fa 76%);
    border: 1px solid #a0bcf948;
    border-radius: 12px;
    box-shadow: 0 14px 40px #02091f8c, inset 0 1px #ffe5be1a;
  }
  .actions:not(.single-action) #portal-actions.expanded { display: grid; gap: 2px }
  .actions:not(.single-action) #portal-actions > :is(a,button) span,
  #portal-tools :deep(.sky-switch span), #portal-tools :deep(.gallery-tools span) { display: inline }
  #portal-tools :deep(.gallery-tools) { display: contents }
  .actions:not(.single-action) #portal-actions :deep(:is(button, a)) {
    display: flex;
    justify-content: start;
    width: 100%;
    padding: 0 12px;
    gap: 13px;
    min-height: 44px;
    border-radius: 6px;
    font-size: 14px;
  }
  .actions:not(.single-action) #portal-actions :deep(:is(button, a):is(:hover, :focus-visible)) {
    color: var(--gold);
    background: #adcfff14;
  }
}
@media (max-width: 620px) {
  .portal-header { display: flex; justify-content: space-between }
  .single-action a span { display: none }
  nav a { font-size: 14px; letter-spacing: .045em }
}
</style>
