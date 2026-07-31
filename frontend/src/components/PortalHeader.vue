<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight, Github, Mail, Menu, X } from 'lucide-vue-next'
import ThemeToggle from '@/components/ThemeToggle.vue'

const isMenuOpen = ref(false)

const links = [
  { label: '首页', to: '/' },
  { label: '画廊', to: '/gallery' },
  { label: '管理', to: '/admin' },
]
</script>

<template>
  <header class="portal-header">
    <div class="header-inner">
      <RouterLink to="/" class="brand" aria-label="Nobeta 首页" @click="isMenuOpen = false">
        <span class="brand-name">Nobeta</span>
        <span class="brand-divider">/</span>
        <span class="brand-caption">Stephen.Nobeta</span>
      </RouterLink>

      <nav class="desktop-nav" aria-label="主导航">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          exact-active-class="is-active"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="header-actions">
        <a
          class="round-action desktop-action"
          href="https://github.com/Nobeta-Work"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="打开 Nobeta GitHub"
        >
          <Github :size="18" :stroke-width="1.35" />
        </a>
        <a class="round-action desktop-action" href="mailto:qw1450975458@163.com" aria-label="发送邮件联系 Nobeta">
          <Mail :size="18" :stroke-width="1.35" />
        </a>
        <ThemeToggle variant="portal" />
        <button
          type="button"
          class="round-action menu-action"
          :aria-expanded="isMenuOpen"
          aria-label="切换导航菜单"
          @click="isMenuOpen = !isMenuOpen"
        >
          <X v-if="isMenuOpen" :size="19" :stroke-width="1.35" />
          <Menu v-else :size="19" :stroke-width="1.35" />
        </button>
      </div>
    </div>

    <Transition name="mobile-menu">
      <nav v-if="isMenuOpen" class="mobile-nav" aria-label="移动端导航">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="mobile-link"
          exact-active-class="is-active"
          @click="isMenuOpen = false"
        >
          <span>{{ link.label }}</span>
          <ArrowUpRight :size="16" :stroke-width="1.35" aria-hidden="true" />
        </RouterLink>
        <a class="mobile-link" href="https://github.com/Nobeta-Work" target="_blank" rel="noopener noreferrer">
          <span>GitHub</span>
          <ArrowUpRight :size="16" :stroke-width="1.35" aria-hidden="true" />
        </a>
        <a class="mobile-link" href="mailto:qw1450975458@163.com" @click="isMenuOpen = false">
          <span>邮箱联系</span>
          <Mail :size="16" :stroke-width="1.35" aria-hidden="true" />
        </a>
      </nav>
    </Transition>
  </header>
</template>

<style scoped>
.portal-header {
  --header-ink: var(--portal-ink);
  --header-muted: var(--portal-ink-soft);
  --header-faint: var(--portal-ink-faint);
  --header-border: color-mix(in srgb, var(--portal-ink) 26%, transparent);
  --header-action: color-mix(in srgb, var(--portal-ink) 82%, transparent);
  --header-action-border: color-mix(in srgb, var(--portal-ink) 50%, transparent);
  --header-accent: var(--portal-accent);
  --header-focus: color-mix(in srgb, var(--portal-accent) 18%, transparent);
  --header-mobile-border: color-mix(in srgb, var(--portal-ink) 18%, transparent);
  --header-mobile-rule: color-mix(in srgb, var(--portal-ink) 11%, transparent);
  --header-bg: var(--portal-header-bg);
  --header-mobile-bg: var(--portal-header-mobile-bg);
  position: fixed;
  inset: 0 0 auto;
  z-index: 60;
  height: 4.75rem;
  color: var(--header-ink);
  border-bottom: 1px solid var(--header-border);
  background: var(--header-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  transition: color 350ms ease, border-color 350ms ease, background 350ms ease;
}

.header-inner {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: clamp(2rem, 5vw, 5rem);
  width: 100%;
  height: 100%;
  padding: 0 clamp(1rem, 3vw, 3rem);
}

.brand {
  display: inline-flex;
  align-items: baseline;
  gap: 0.72rem;
  min-width: max-content;
  color: inherit;
  text-decoration: none;
}

.brand-name {
  font-family: 'Segoe Print', 'Bradley Hand', 'STKaiti', cursive;
  font-size: clamp(1.1rem, 1.6vw, 1.48rem);
  letter-spacing: 0.07em;
}

.brand-divider {
  color: var(--header-faint);
  font-weight: 300;
}

.brand-caption {
  color: var(--header-muted);
  font-size: 0.69rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.desktop-nav {
  display: flex;
  align-items: stretch;
  align-self: stretch;
  gap: clamp(1.5rem, 3vw, 3.1rem);
}

.nav-link {
  display: inline-flex;
  align-items: center;
  position: relative;
  color: var(--header-muted);
  font-size: 0.86rem;
  letter-spacing: 0.16em;
  text-decoration: none;
  transition: color 220ms ease;
}

.nav-link::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0.75rem;
  left: 0;
  height: 1px;
  background: var(--header-accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 360ms cubic-bezier(0.19, 1, 0.22, 1);
}

.nav-link:hover,
.nav-link:focus-visible,
.nav-link.is-active {
  color: var(--header-ink);
}

.nav-link.is-active::after {
  transform: scaleX(1);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.68rem;
}

.round-action {
  display: grid;
  place-items: center;
  width: 2.45rem;
  height: 2.45rem;
  color: var(--header-action);
  border: 1px solid var(--header-action-border);
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  outline: none;
  transition: color 220ms ease, border-color 220ms ease, transform 220ms ease;
}

.round-action:hover,
.round-action:focus-visible {
  color: var(--header-accent);
  border-color: var(--header-accent);
  transform: translateY(-0.1rem);
}

.round-action:focus-visible {
  box-shadow: 0 0 0 3px var(--header-focus);
}

.round-action:active {
  transform: translateY(1px) scale(0.98);
}

.menu-action,
.mobile-nav {
  display: none;
}

.mobile-menu-enter-active,
.mobile-menu-leave-active {
  transition: opacity 220ms ease, transform 320ms cubic-bezier(0.19, 1, 0.22, 1);
}

.mobile-menu-enter-from,
.mobile-menu-leave-to {
  opacity: 0;
  transform: translateY(-0.6rem);
}

@media (max-width: 760px) {
  .portal-header {
    height: 4.35rem;
  }

  .header-inner {
    grid-template-columns: 1fr auto;
  }

  .brand-caption,
  .desktop-nav,
  .desktop-action {
    display: none;
  }

  .menu-action {
    display: grid;
  }

  .mobile-nav {
    display: grid;
    padding: 0.7rem 1rem 1rem;
    border-bottom: 1px solid var(--header-mobile-border);
    background: var(--header-mobile-bg);
  }

  .mobile-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.86rem 0.2rem;
    color: var(--header-muted);
    border-bottom: 1px solid var(--header-mobile-rule);
    font-size: 0.82rem;
    letter-spacing: 0.16em;
    text-decoration: none;
  }

  .mobile-link.is-active {
    color: var(--header-accent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .nav-link::after,
  .round-action,
  .mobile-menu-enter-active,
  .mobile-menu-leave-active {
    transition: none;
  }
}
</style>
