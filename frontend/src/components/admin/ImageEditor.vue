<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowUpRight, Copy, Trash2, X } from 'lucide-vue-next'
import { deleteAdminImage, updateImageMetadata } from '@/api/media'
import type { GalleryImageListItem, GalleryImageMetadata } from '@/types/media'
import { ApiError } from '@/types/api'
import AdminDialog from './AdminDialog.vue'
import { copyUrl, formatSize } from './mediaTools'

const props = defineProps<{ image: GalleryImageListItem; tags: string[] }>()
const emit = defineEmits<{
  dismiss: []
  saved: [metadata: GalleryImageMetadata]
  removed: []
}>()
const originalName = props.image.displayName || props.image.originalFilename
const displayName = ref(originalName)
const shown = ref(props.image.shown)
const selected = ref([...props.image.tags])
const pending = ref('')
const tagField = ref<HTMLInputElement>()
const busy = ref(false)
const error = ref('')
const copied = ref('')
const dirty = computed(() => displayName.value !== originalName || shown.value !== props.image.shown
  || pending.value.trim() !== '' || selected.value.length !== props.image.tags.length
  || selected.value.some((tag, i) => tag !== props.image.tags[i]))

function reset() {
  displayName.value = originalName
  shown.value = props.image.shown
  selected.value = [...props.image.tags]
  pending.value = error.value = ''
}

function commitTags() {
  const additions = pending.value.split(/[,，、\n]+/).map(s => s.trim().replace(/^#+/, '').trim()).filter(Boolean)
  const tags = Array.from(new Set([...selected.value, ...additions]))
  if (tags.length > 32 || tags.some(tag => tag.length > 64)) {
    error.value = '最多可以添加 32 个标签，每个标签不超过 64 个字符。'
    return false
  }
  selected.value = tags
  pending.value = error.value = ''
  return true
}

function handleTagKey(e: KeyboardEvent) {
  if (e.isComposing || e.ctrlKey || e.metaKey) return
  if (e.key === 'Backspace' && !pending.value && !e.repeat) {
    selected.value.pop()
  } else if (['Enter', ',', '，', '、'].includes(e.key)) {
    e.preventDefault()
    commitTags()
  }
}

async function save() {
  if (busy.value || !dirty.value) return
  if (!displayName.value.trim()) {
    error.value = '请输入作品名'
    return
  }
  if (!commitTags()) return
  const metadata = { displayName: displayName.value.trim(), tags: selected.value, shown: shown.value }
  busy.value = true
  try {
    await updateImageMetadata(props.image.id, metadata)
    emit('saved', metadata)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : '保存失败，请稍后重试'
  } finally {
    busy.value = false
  }
}

async function copy() {
  copied.value = await copyUrl(props.image.downloadUrl)
}

async function remove() {
  if (busy.value || !window.confirm('确定删除「' + originalName + '」？图片原件将被删除，已分享的链接也会失效。')) return
  busy.value = true
  try {
    await deleteAdminImage(props.image.id)
    emit('removed')
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : '删除失败，请稍后重试'
  } finally {
    busy.value = false
  }
}

function dismiss() {
  if (!dirty.value || window.confirm('放弃尚未保存的修改？')) emit('dismiss')
}
</script>

<template>
  <AdminDialog title="编辑作品" :busy="busy" @dismiss="dismiss">
    <template #meta>
      <span class="adm-muted">
        <template v-if="image.width && image.height">{{ image.width }} × {{ image.height }} · </template>
        {{ formatSize(image.fileSize) }}
      </span>
    </template>
    <form autocomplete="off" @submit.prevent="save" @keydown.ctrl.enter.prevent="save" @keydown.meta.enter.prevent="save">
      <div class="visual">
        <div class="preview"><img :src="image.downloadUrl" :alt="originalName" /></div>
        <div class="commands">
          <a :href="image.downloadUrl" target="_blank" rel="noopener noreferrer"><ArrowUpRight :size="15" />查看原图</a>
          <button type="button" @click="copy">
            <Copy :size="14" />{{ copied || '复制链接' }}
          </button>
          <button type="button" :disabled="busy" @click="remove"><Trash2 :size="14" />删除</button>
        </div>
      </div>

      <fieldset :disabled="busy">
        <label class="adm-field">
          作品名
          <input v-model="displayName" type="text" required maxlength="255" class="adm-input" placeholder="给作品起个名字" />
        </label>
        <div class="adm-field">
          <label for="image-tag">标签</label>
          <div class="tag-box adm-input" @click.self="tagField?.focus()">
            <button
              v-for="(tag, index) in selected" :key="tag" type="button" :aria-label="'移除标签 ' + tag"
              @click="selected.splice(index, 1); tagField?.focus()"
            >{{ tag }}<X :size="13" /></button>
            <input
              id="image-tag" ref="tagField" v-model="pending" list="image-suggestions" aria-describedby="tag-help"
              :placeholder="selected.length ? '+ 添加' : '添加标签'" enterkeyhint="done"
              @keydown="handleTagKey"
            />
            <datalist id="image-suggestions">
              <option v-for="tag in tags.filter(t => !selected.includes(t))" :key="tag" :value="tag" />
            </datalist>
          </div>
          <span id="tag-help" class="adm-muted">按回车添加，多个标签用逗号分隔</span>
        </div>
        <div class="visibility">
          <label class="adm-toggle">
            在画廊展出
            <input v-model="shown" type="checkbox" role="switch" />
          </label>
          <p class="adm-muted">隐藏作品后，已有图片链接仍可访问。</p>
        </div>
        <p v-if="error" class="adm-error" role="alert">{{ error }}</p>
        <div class="buttons">
          <button type="button" class="adm-button" :disabled="!dirty" @click="reset">还原</button>
          <button type="submit" class="adm-primary" :disabled="!dirty" aria-keyshortcuts="Control+Enter Meta+Enter">
            {{ busy ? '正在处理…' : '保存更改' }}
          </button>
        </div>
      </fieldset>
    </form>
  </AdminDialog>
</template>

<style scoped>
form { display: grid; grid-template-columns: minmax(0,1.4fr) minmax(285px,1fr); gap: 28px; align-items: stretch; padding: 24px 28px 28px; }
.visual, fieldset { display: flex; flex-direction: column; min-width: 0; gap: 16px; }
.preview { position: relative; min-height: clamp(300px,33svh,360px); background: #050c1c; border-radius: 8px; overflow: hidden; flex: 1; }
.preview img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
.commands, .buttons, .commands > * { display: flex; align-items: center; gap: 12px; }
.commands { gap: clamp(14px,2vw,22px); font-size: 13px; color: var(--adm-blue); }
.commands > * { gap: 6px; min-height: 36px; }
.commands > :last-child { color: var(--adm-danger); margin-left: auto; }
.commands > *:hover { color: white; }
.tag-box { display: flex; align-items: center; flex-wrap: wrap; padding: 7px; gap: 6px; cursor: text; }
.tag-box input { min-width: 0; flex: 1 1 84px; height: 28px; padding-inline: 4px; outline: 0; }
.tag-box button { display: flex; align-items: center; gap: 4px; max-width: 100%; min-height: 28px; font-size: 13px; padding: 3px 8px; border-radius: 5px; background: #20355e; color: #dbe7ff; overflow-wrap: anywhere; }
.tag-box button:hover { background: #2b4274; }
.visibility { padding-top: 13px; border-top: 1px solid var(--line); }
.visibility p { margin-top: 7px; }
.buttons { margin-top: auto; }
.buttons .adm-primary { flex: 1; }
.buttons .adm-button { min-width: 86px; }
@media (max-width: 760px) {
  form { padding: 16px; grid-template-columns: minmax(0,1fr); gap: 14px; }
  .visual { gap: 6px; }
  .preview { min-height: clamp(120px,26svh,230px); }
  .commands { font-size: 12px; gap: 10px; }
}
</style>
