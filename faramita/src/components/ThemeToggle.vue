<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '@/composables/useTheme'

const { isDark, toggleTheme } = useTheme()

defineProps<{
  class?: string
}>()
</script>

<template>
  <button type="button" :class="['surface-button-icon', $props.class]" aria-label="Toggle Theme" @click="toggleTheme">
    <Sun v-if="!isDark" class="w-4 h-4" />
    <Moon v-else class="w-4 h-4" />
  </button>
</template>
