<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps<{ title: string; busy?: boolean }>()
const emit = defineEmits<{ dismiss: [] }>()
const dialog = ref<HTMLDialogElement>()
const headingId = useId()

function dismiss() {
  if (!props.busy) emit('dismiss')
}

onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <dialog ref="dialog" class="admin-dialog" :aria-labelledby="headingId" @cancel.prevent="dismiss" @click.self="dismiss">
    <div>
      <header>
        <h2 :id="headingId"><i class="adm-star" />{{ title }}</h2>
        <slot name="meta" />
        <button type="button" class="adm-icon" :disabled="busy" aria-label="关闭" @click="dismiss">
          <X :size="20" />
        </button>
      </header>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.admin-dialog {
  width: min(930px, calc(100% - 32px)); max-width: none; max-height: calc(100dvh - 40px);
  margin: auto; padding: 0; border: 1px solid #a5bcff40; border-radius: 15px;
  color: #edf2ff; background: linear-gradient(145deg,#111e3a,#0b142b);
  box-shadow: 0 16px 84px #010619ab; overscroll-behavior: contain;
}
.admin-dialog::backdrop { background: #020616bd; backdrop-filter: blur(6px); }
header {
  position: sticky; z-index: 1; top: 0; background: #101c37fb; border-bottom: 1px solid var(--line);
  display: flex; align-items: center; gap: 12px; padding: 14px 22px 14px 28px;
}
header button { margin-left: auto; }
h2 { flex: none; font: 600 24px/1.35 var(--song); display: flex; align-items: center; gap: 10px; letter-spacing: .045em; }
.adm-star { width: 13px; height: 13px; }
@media (max-width: 640px) {
  .admin-dialog { width: calc(100% - 20px); max-height: calc(100dvh - 20px); }
  header { padding: 8px 8px 8px 16px; gap: 8px; }
  h2 { font-size: 21px; }
}
@media (prefers-reduced-motion: no-preference) {
  .admin-dialog[open] { animation: admin-open .22s ease-out; }
  @keyframes admin-open { from { opacity: 0; transform: translateY(8px) scale(.99); } }
}
</style>
