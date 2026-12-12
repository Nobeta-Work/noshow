<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpRight, ChevronRight, Search, X } from 'lucide-vue-next'
import type { GuidePublicListItem } from '@/types/guide'
import GuideIcon from '@/components/GuideIcon.vue'

const props = defineProps<{
  nodes: { guide: GuidePublicListItem; target: { to: string } | { href: string } }[]
  status: string
  eclipse: boolean
}>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const query = ref('')
const matches = computed(() => {
  const term = query.value.trim().toLowerCase()
  if (!term) return props.nodes
  return props.nodes.filter(({ guide }) =>
    [guide.title, guide.subtitle, guide.description].some(text => text?.toLowerCase().includes(term)))
})

onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <dialog
    ref="dialog" :data-eclipse="eclipse" aria-labelledby="directory-title"
    @cancel.prevent="emit('close')" @click.self="emit('close')"
  >
    <header>
      <h2 id="directory-title">星环导航</h2>
      <span class="count" aria-live="polite">{{ String(matches.length).padStart(2, '0') }}</span>
      <i aria-hidden="true"></i>
      <label v-if="nodes.length > 8">
        <Search :size="16" />
        <input v-model="query" type="search" placeholder="搜索导航" aria-label="搜索导航" />
      </label>
      <button type="button" autofocus aria-label="关闭卡片导航" @click="emit('close')"><X :size="21" /></button>
    </header>
    <nav v-if="matches.length" aria-labelledby="directory-title">
      <component
        v-for="{ guide, target } in matches" :key="guide.slug"
        :is="'href' in target ? 'a' : RouterLink" v-bind="target"
        :title="guide.title" class="card" @click="emit('close')"
      >
        <span class="emblem"><GuideIcon :guide="guide" /></span>
        <span class="copy">
          <strong>{{ guide.title }}</strong>
          <small v-if="guide.subtitle || guide.description">{{ guide.subtitle || guide.description }}</small>
        </span>
        <ArrowUpRight v-if="'href' in target" :size="16" /><ChevronRight v-else :size="16" />
      </component>
    </nav>
    <p v-else role="status">{{ nodes.length ? '没有匹配的导航' : status || '正在载入导航…' }}</p>
  </dialog>
</template>

<style scoped>
dialog {
  --accent: var(--gold);
  width: min(1240px, 90vw);
  max-width: none;
  max-height: 80vh;
  max-height: 80dvh;
  margin: auto;
  padding: 0;
  overflow: hidden;
  background: transparent;
  border: 0;
  color: var(--ivory);
}
dialog[open] { display: flex; flex-direction: column; gap: 22px }
dialog[data-eclipse=true] { --accent: #cbeaff; color: #f0f7ff }
dialog::backdrop { background: radial-gradient(ellipse at 50% 18%, #18213a99, #030b1bef 85%); backdrop-filter: blur(16px) }
dialog[data-eclipse=true]::backdrop { background: radial-gradient(ellipse at 50% 18%, #122a498c, #020919ed 85%) }
header, label, button, .card { display: flex; align-items: center }
header { gap: 16px; margin: 4px; flex-wrap: wrap }
h2 { font: 600 clamp(24px, 3vw, 36px)/1.4 var(--song); letter-spacing: .16em }
.count { font: italic 20px Georgia, serif; color: var(--accent) }
i { position: relative; height: 1px; background: linear-gradient(90deg, var(--accent), #a7caff30); flex: 1 }
i::before { content: ""; position: absolute; top: -7px; left: -3px; width: 15px; height: 15px; background: var(--accent); clip-path: var(--star) }
label { gap: 10px; padding: 8px 14px; border: 1px solid #adc9f23b; border-radius: 22px; background: #07122699; color: #bed1e8 }
input { width: 170px; min-width: 0; background: transparent; outline: none; font-size: 16px }
input::placeholder { color: #afbed5; font-size: 14px }
button { width: 42px; height: 42px; justify-content: center; border-radius: 50%; border: 1px solid #adc9f23b }
button:is(:hover,:focus-visible), label:focus-within { border-color: var(--accent); color: var(--accent); outline: none }
nav {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(228px, 1fr));
  gap: 12px;
  padding: 4px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.card {
  min-width: 0;
  min-height: 94px;
  gap: 14px;
  padding: 16px;
  border: 1px solid #b4d4ff33;
  border-radius: 4px 18px;
  background: linear-gradient(110deg,#233a5cb8,#0a192eca);
  transition: border-color .25s, background-color .25s, transform .25s;
}
.card:is(:hover,:focus-visible) { border-color: var(--accent); background-color: #466188; transform: translateY(-2px); outline: none }
.card > svg { flex: none; margin-left: auto; color: var(--accent) }
.emblem { width: 42px; height: 42px; flex: none; color: var(--accent) }
.emblem :deep(:is(img,svg)) { height: 100%; width: 100%; object-fit: contain; border-radius: 6px; stroke-width: 1.25 }
.copy { min-width: 0 }
strong, small { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis }
strong { font: 600 19px/1.45 var(--song); letter-spacing: .07em }
small { font-size: 13px; margin-top: 4px; color: #becde2 }
p { text-align: center; padding: 32px; color: #c3d4ea }
@media (max-width: 620px) {
  dialog[open] { gap: 12px; width: 94vw; max-height: 88dvh }
  header { gap: 12px }
  label { order: 1; width: 100% }
  input { flex: 1 }
  nav { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 9px }
  .card { min-height: 84px; padding: 10px; gap: 10px }
  .card > svg { display: none }
  .emblem { width: 30px; height: 30px }
  strong { font-size: 16px; letter-spacing: .025em }
  small { font-size: 12px }
}
@media (prefers-reduced-motion: no-preference) {
  dialog[open] { animation: arrive .36s ease-out }
  @keyframes arrive { from { opacity: 0; transform: translateY(12px) } }
}
@media (prefers-reduced-motion: reduce) { .card { transition: none } }
</style>
