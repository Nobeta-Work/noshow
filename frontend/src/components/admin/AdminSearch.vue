<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Search } from 'lucide-vue-next'

const query = defineModel<string>({ required: true })
defineProps<{ placeholder: string }>()
const search = ref<HTMLInputElement>()

function focusSearch(e: KeyboardEvent) {
  if (e.key !== '/' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
  if (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]')) return
  if (document.querySelector('dialog[open], [role="dialog"]')) return
  e.preventDefault()
  search.value?.focus()
}

onMounted(() => window.addEventListener('keydown', focusSearch))
onBeforeUnmount(() => window.removeEventListener('keydown', focusSearch))
</script>

<template>
  <label class="adm-search">
    <Search :size="16" />
    <input ref="search" v-model="query" :placeholder="placeholder" :aria-label="placeholder" type="search" autocomplete="off" aria-keyshortcuts="/" />
    <kbd aria-hidden="true">/</kbd>
  </label>
</template>
