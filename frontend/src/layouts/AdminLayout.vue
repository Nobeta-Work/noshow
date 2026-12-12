<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowUpRight, FolderOpen, Images, ListOrdered, LogOut } from 'lucide-vue-next'
import PortalBrand from '@/components/PortalBrand.vue'
import Footer from '@/components/Footer.vue'
import { useAuthStore } from '@/stores/auth'
import '@/assets/styles/admin.css'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const name = computed(() => auth.currentUser?.displayName || auth.currentUser?.username)
const loginPage = computed(() => route.name === 'admin-login')
const signingOut = ref(false)
const error = ref('')
const sections = [
  { title: '图片素材', path: '/admin/images', icon: Images },
  { title: '导航管理', path: '/admin/guides', icon: ListOrdered },
  { title: '文件', path: '/admin/files', icon: FolderOpen },
]

async function logout() {
  if (signingOut.value) return
  signingOut.value = true
  error.value = ''
  try {
    await auth.logout()
    await router.replace({ name: 'home' })
  } catch {
    error.value = '暂时无法退出，请稍后再试。'
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="admin-console">
    <header class="console-header">
      <PortalBrand />
      <nav aria-label="主导航">
        <RouterLink to="/">首页</RouterLink>
        <RouterLink to="/gallery">画廊</RouterLink>
        <RouterLink to="/admin" aria-current="page">管理</RouterLink>
      </nav>
      <div v-if="auth.isAuthenticated" class="account">
        <span :title="name">{{ name }}</span>
        <button type="button" class="adm-icon" :disabled="signingOut" title="退出登录" aria-label="退出登录" @click="logout">
          <LogOut :size="18" />
        </button>
      </div>
    </header>
    <p v-if="error" class="adm-error text-center" role="alert">{{ error }}</p>
    <div :class="loginPage ? 'login-area' : 'console-shell'">
      <aside v-if="!loginPage">
        <div class="side-links">
          <h2><i class="adm-star" />站点管理</h2>
          <nav aria-label="管理功能">
            <RouterLink
              v-for="link in sections"
              :key="link.path"
              :to="link.path"
              :class="{ current: route.path.startsWith(link.path) }"
            >
              <component :is="link.icon" :size="18" />{{ link.title }}
            </RouterLink>
          </nav>
          <RouterLink to="/gallery" class="gallery-link">查看画廊 <ArrowUpRight :size="17" /></RouterLink>
        </div>
      </aside>
      <main class="min-w-0"><slot /></main>
    </div>
    <Footer />
  </div>
</template>

<style scoped>
.console-header {
  display: grid;
  grid-template-columns: minmax(0,1fr) auto minmax(0,1fr);
  align-items: center;
  justify-items: start;
  position: sticky;
  top: 0;
  z-index: 15;
  height: var(--header);
  padding: 0 var(--inset);
  border-bottom: 1px solid var(--line);
  background: #060d20ed;
  backdrop-filter: blur(18px);
}
.console-header nav, .account, .side-links h2, .side-links a { display: flex; align-items: center; }
.console-header nav { gap: clamp(18px,3vw,44px); font-size: 16px; letter-spacing: .12em; color: #bec8e3; }
.console-header nav a { position: relative; line-height: 44px; }
.console-header nav a:is([aria-current],:hover) { color: var(--gold); }
.console-header nav a[aria-current]::after {
  content: ''; position: absolute; left: 50%; bottom: -3px;
  width: 13px; height: 13px; transform: translateX(-50%);
  background: var(--gold); clip-path: var(--adm-star);
}
.account { min-width: 0; justify-self: end; gap: 10px; color: var(--sub); }
.account span { max-width: min(25vw, 17em); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.login-area { padding-bottom: 56px; }
.console-shell {
  display: grid;
  grid-template-columns: clamp(160px,14vw,218px) minmax(0,1fr);
  gap: clamp(20px,2.4vw,46px);
  max-width: 1800px;
  min-height: calc(100svh - var(--header));
  margin: auto;
  padding: clamp(22px,2.3vw,42px) var(--inset) calc(76px + env(safe-area-inset-bottom));
}
aside { border-right: 1px solid var(--line); padding-right: 1.6vw; }
.side-links { position: sticky; top: calc(var(--header) + 28px); }
.side-links h2 { gap: 8px; margin: 9px 12px 18px; color: var(--sub); font-size: 12px; letter-spacing: .12em; }
.side-links nav { display: grid; gap: 5px; padding-bottom: 24px; margin-bottom: 16px; border-bottom: 1px solid var(--line); }
.side-links a { min-height: 46px; padding: 0 12px; gap: 12px; color: #b2bfde; border-radius: 8px; white-space: nowrap; }
.side-links a.current { background: #89a7ff24; color: #e0ebff; }
.side-links a:hover { background: #a9c4ff1f; color: white; }
@media (max-width: 1020px) {
  .console-shell { display: block; padding-top: 12px; }
  aside { border: 0; padding: 0; margin-bottom: 20px; }
  .side-links { position: static; display: flex; align-items: center; justify-content: space-between; }
  .side-links h2 { display: none; }
  .side-links nav { display: flex; margin: 0; padding: 0; border: 0; }
  .side-links a { min-height: 41px; font-size: 14px; gap: 7px; }
}
@media (max-width: 640px) {
  .console-header { display: flex; justify-content: space-between; gap: 6px; }
  .console-header nav { gap: 3.7vw; font-size: 14px; letter-spacing: .02em; }
  .account span, .side-links a svg { display: none; }
  .side-links a { padding: 0 clamp(6px,1.8vw,10px); font-size: 13px; }
  .side-links nav { gap: 0; }
}
</style>
