<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '@/composables/useTheme'

const { isDark, toggleTheme } = useTheme()

withDefaults(defineProps<{
  class?: string
  variant?: 'surface' | 'portal'
}>(), {
  class: '',
  variant: 'surface',
})
</script>

<template>
  <button
    type="button"
    :class="[$props.variant === 'portal' ? 'theme-toggle-portal' : 'surface-button-icon', $props.class]"
    :aria-label="isDark ? '切换到亮色主题' : '切换到暗色主题'"
    @click="toggleTheme"
  >
    <Sun v-if="isDark" class="w-4 h-4" />
    <Moon v-else class="w-4 h-4" />
  </button>
</template>

<style scoped>
.theme-toggle-portal {
  display: grid;
  place-items: center;
  width: 2.45rem;
  height: 2.45rem;
  padding: 0;
  color: var(--portal-ink-soft);
  border: 1px solid var(--portal-border);
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  outline: none;
  transition: color 220ms ease, border-color 220ms ease, background 220ms ease, transform 220ms ease;
}

.theme-toggle-portal:hover,
.theme-toggle-portal:focus-visible {
  color: var(--portal-accent);
  border-color: var(--portal-accent);
  background: var(--portal-accent-wash);
  transform: translateY(-0.1rem);
}

.theme-toggle-portal:focus-visible {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--portal-accent) 18%, transparent);
}

.theme-toggle-portal:active {
  transform: translateY(1px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .theme-toggle-portal {
    transition: none;
  }
}
</style>
