<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import { Check, FolderOpen, LoaderCircle, Upload } from 'lucide-vue-next'
import { getAdminFiles, getAdminImages, uploadAdminFile, uploadAdminImage } from '@/api/media'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem, StoredFileListItem } from '@/types/media'
import { prepareImageUpload } from '@/utils/imageUpload'
import AdminDialog from './AdminDialog.vue'

const value = defineModel<string>({ required: true })
const props = defineProps<{ label: string; kind: 'image' | 'file'; error?: string; required?: boolean }>()
const emit = defineEmits<{ uploading: [active: boolean] }>()
const id = useId()
const image = computed(() => props.kind === 'image')
const preview = computed(() => image.value && /^(https?:\/\/|\/(?!\/))/.test(value.value))
const fileInput = ref<HTMLInputElement>()
const pickerOpen = ref(false)
const uploading = ref(false)
const loading = ref(false)
const success = ref('')
const localError = ref('')
const resources = ref<(GalleryImageListItem | StoredFileListItem)[]>([])
const nextCursor = ref<number | null>(null)
let generation = 0
onBeforeUnmount(() => { generation++ })

function select(url: string, message: string) {
  value.value = url
  success.value = message
  pickerOpen.value = false
  localError.value = ''
}

async function handleUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.item(0)
  if (!file || uploading.value) return
  uploading.value = true
  emit('uploading', true)
  success.value = localError.value = ''
  try {
    if (image.value) {
      const { uploadFile, width, height } = await prepareImageUpload(file, !['image/gif', 'image/webp'].includes(file.type))
      select((await uploadAdminImage(uploadFile, width, height)).downloadUrl, '已上传，图片不在画廊展出')
    } else {
      select((await uploadAdminFile(file)).downloadUrl, '已上传并填入地址')
    }
  } catch (e) {
    localError.value = e instanceof ApiError ? e.message : '上传失败，请重试'
  } finally {
    uploading.value = false
    emit('uploading', false)
    input.value = ''
  }
}

async function load(append = false) {
  const current = ++generation
  if (!append) {
    pickerOpen.value = true
    resources.value = []
    nextCursor.value = null
  }
  loading.value = true
  localError.value = ''
  try {
    const list = image.value ? getAdminImages : getAdminFiles
    const page = await list(nextCursor.value, 24)
    if (current !== generation) return
    resources.value.push(...page.items)
    nextCursor.value = page.hasMore ? page.nextCursor : null
  } catch (e) {
    if (current === generation) localError.value = e instanceof ApiError ? e.message : '资源加载失败'
  } finally {
    if (current === generation) loading.value = false
  }
}
</script>

<template>
  <div class="adm-field">
    <div class="flex flex-wrap items-center gap-2">
      <label :for="id" class="mr-auto">{{ label }}</label>
      <button type="button" :disabled="uploading" @click="fileInput?.click()">
        <LoaderCircle v-if="uploading" :size="14" class="animate-spin" /><Upload v-else :size="14" />上传
      </button>
      <button type="button" :disabled="uploading" @click="load()">
        <FolderOpen :size="14" />选择{{ image ? '图片' : '文件' }}
      </button>
      <input ref="fileInput" type="file" hidden :accept="image ? 'image/*' : undefined" @change="handleUpload" />
    </div>
    <div class="flex items-center gap-2">
      <img v-if="preview" :src="value" alt="图标" class="size-10 object-contain" />
      <input
        :id="id" v-model="value" type="text" class="adm-input" :disabled="uploading" :required="required"
        maxlength="500" placeholder="https://… 或站内路径" :aria-invalid="!!props.error"
        @input="success = localError = ''"
      />
    </div>
    <span v-if="success" class="flex items-center gap-1 adm-muted" role="status"><Check :size="13" />{{ success }}</span>
    <small v-if="localError && !pickerOpen" role="alert">{{ localError }}</small>
    <small v-if="props.error" role="alert">{{ props.error }}</small>

    <AdminDialog v-if="pickerOpen" :title="image ? '选择图片' : '选择文件'" @dismiss="pickerOpen = false">
      <div class="p-5">
        <div :class="image ? 'grid grid-cols-2 gap-3 md:grid-cols-4' : 'grid gap-2'">
          <button
            v-for="item in resources" :key="item.id" type="button" class="resource"
            @click="select(item.downloadUrl, '已选择素材')"
          >
            <img v-if="image" :src="item.downloadUrl" alt="" class="aspect-[4/3] w-full object-cover" loading="lazy" />
            <span class="block truncate p-2">{{ 'displayName' in item ? item.displayName || item.originalFilename : item.originalFilename }}</span>
          </button>
        </div>
        <p v-if="localError" class="adm-error" role="alert">{{ localError }}</p>
        <p v-if="loading" class="text-center py-6" role="status">正在加载…</p>
        <div v-else-if="nextCursor !== null || localError" class="adm-more">
          <button type="button" class="adm-button" @click="load(true)">{{ localError ? '重试' : '加载更多' }}</button>
        </div>
        <p v-else-if="!resources.length" class="adm-empty">暂无可选资源</p>
      </div>
    </AdminDialog>
  </div>
</template>

<style scoped>
.adm-field > div:first-child button { display: flex; align-items: center; gap: 4px; min-height: 26px; color: var(--adm-blue); }
.adm-field > div:first-child button:hover { color: white; }
.resource { min-width: 0; border-radius: 6px; overflow: hidden; background: #192949; color: #dae6fc; text-align: left; }
.resource:hover { background: #283f6a; }
small { font-size: 13px; color: var(--adm-danger); }
</style>
