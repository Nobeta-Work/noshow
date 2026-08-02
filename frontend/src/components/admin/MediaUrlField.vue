<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Check, FileUp, ImagePlus, Images, LoaderCircle, X } from 'lucide-vue-next'
import { getAdminFiles, getAdminImages, uploadAdminFile, uploadAdminImage } from '@/api/media'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem, StoredFileListItem } from '@/types/media'
import { prepareImageUpload } from '@/utils/imageUpload'

const value = defineModel<string>({ required: true })
const fieldId = useId()
const props = withDefaults(defineProps<{
  label: string
  kind: 'image' | 'file'
  placeholder?: string
  error?: string
}>(), {
  placeholder: 'https://... 或 /path',
  error: '',
})

const fileInput = ref<HTMLInputElement | null>(null)
const pickerOpen = ref(false)
const uploading = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const message = ref('')
const pickerError = ref('')
const images = ref<GalleryImageListItem[]>([])
const files = ref<StoredFileListItem[]>([])
const nextCursor = ref<number | null>(null)
const hasMore = ref(false)

const accept = computed(() => props.kind === 'image' ? 'image/*,.gif' : undefined)
const pickerTitle = computed(() => props.kind === 'image' ? '从画廊选择' : '从文件库选择')

function chooseUpload() {
  fileInput.value?.click()
}

async function handleUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.item(0)
  if (!file) return

  uploading.value = true
  message.value = ''
  pickerError.value = ''
  try {
    if (props.kind === 'image') {
      const { uploadFile, width, height } = await prepareImageUpload(file)
      const result = await uploadAdminImage(uploadFile, width, height)
      value.value = result.downloadUrl
    } else {
      const result = await uploadAdminFile(file)
      value.value = result.downloadUrl
    }
    message.value = '已上传并填入地址'
  } catch (error) {
    pickerError.value = error instanceof ApiError ? error.message : '上传失败，请重试'
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function openPicker() {
  pickerOpen.value = true
  images.value = []
  files.value = []
  nextCursor.value = null
  hasMore.value = false
  pickerError.value = ''
  await loadResources(false)
}

async function loadResources(append: boolean) {
  if (loading.value || loadingMore.value) return
  append ? loadingMore.value = true : loading.value = true
  pickerError.value = ''

  try {
    if (props.kind === 'image') {
      const page = await getAdminImages(append ? nextCursor.value : null, 24)
      images.value = append ? [...images.value, ...page.items] : page.items
      nextCursor.value = page.nextCursor
      hasMore.value = page.hasMore
    } else {
      const page = await getAdminFiles(append ? nextCursor.value : null, 24)
      files.value = append ? [...files.value, ...page.items] : page.items
      nextCursor.value = page.nextCursor
      hasMore.value = page.hasMore
    }
  } catch (error) {
    pickerError.value = error instanceof ApiError ? error.message : '资源加载失败'
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function selectResource(url: string) {
  value.value = url
  message.value = props.kind === 'image' ? '已选择画廊图片' : '已选择文件'
  pickerOpen.value = false
}
</script>

<template>
  <div class="grid min-w-0 gap-2">
    <label :for="fieldId" class="text-sm font-medium text-gray-700 dark:text-gray-200">{{ label }}</label>

    <div v-if="kind === 'image' && value" class="flex min-w-0 items-center gap-3 rounded-2xl bg-black/[0.035] p-2 dark:bg-white/[0.05]">
      <img :src="value" alt="当前 Logo 预览" class="h-12 w-16 shrink-0 rounded-xl object-contain" />
      <span class="min-w-0 truncate text-xs text-muted" :title="value">{{ value }}</span>
    </div>

    <input :id="fieldId" v-model="value" type="text" class="surface-input min-w-0" :placeholder="placeholder" />

    <div class="flex flex-wrap gap-2">
      <button type="button" class="surface-button-secondary gap-2 px-3 py-2 text-xs" :disabled="uploading" @click="chooseUpload">
        <LoaderCircle v-if="uploading" class="h-4 w-4 animate-spin" />
        <ImagePlus v-else-if="kind === 'image'" class="h-4 w-4" />
        <FileUp v-else class="h-4 w-4" />
        {{ uploading ? '上传中' : '上传' }}
      </button>
      <button type="button" class="surface-button-secondary gap-2 px-3 py-2 text-xs" :disabled="uploading" @click="openPicker">
        <Images class="h-4 w-4" />
        {{ kind === 'image' ? '选择图片' : '选择文件' }}
      </button>
      <input ref="fileInput" type="file" class="hidden" :accept="accept" @change="handleUpload" />
    </div>

    <span v-if="message" class="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
      <Check class="h-3.5 w-3.5" />{{ message }}
    </span>
    <span v-if="pickerError && !pickerOpen" class="text-xs text-rose-500">{{ pickerError }}</span>
    <span v-if="error" class="text-xs text-rose-500">{{ error }}</span>

    <Teleport to="body">
      <div v-if="pickerOpen" class="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" @click.self="pickerOpen = false">
        <section class="surface-panel-strong flex max-h-[82dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-2xl" role="dialog" aria-modal="true" :aria-label="pickerTitle">
          <header class="flex items-center justify-between gap-4 px-5 py-4 md:px-6">
            <h2 class="font-heading text-xl text-gray-900 dark:text-white">{{ pickerTitle }}</h2>
            <button type="button" class="surface-button-icon" aria-label="关闭" @click="pickerOpen = false">
              <X class="h-4 w-4" />
            </button>
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 md:px-6 md:pb-6">
            <div v-if="loading" class="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div v-for="index in 8" :key="index" class="h-32 animate-pulse rounded-2xl bg-black/5 dark:bg-white/5" />
            </div>

            <p v-else-if="pickerError" class="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">{{ pickerError }}</p>

            <div v-else-if="kind === 'image' && images.length" class="grid grid-cols-2 gap-3 md:grid-cols-4">
              <button v-for="image in images" :key="image.id" type="button" class="group min-w-0 overflow-hidden rounded-2xl bg-black/[0.035] text-left transition hover:-translate-y-0.5 dark:bg-white/[0.05]" @click="selectResource(image.downloadUrl)">
                <img :src="image.downloadUrl" :alt="image.displayName" :width="image.width ?? undefined" :height="image.height ?? undefined" class="aspect-[4/3] w-full object-cover" loading="lazy" decoding="async" />
                <span class="block truncate px-3 py-2 text-xs text-gray-700 dark:text-gray-200" :title="image.displayName">{{ image.displayName }}</span>
              </button>
            </div>

            <div v-else-if="kind === 'file' && files.length" class="grid gap-2">
              <button v-for="file in files" :key="file.id" type="button" class="flex min-w-0 items-center justify-between gap-4 rounded-2xl bg-black/[0.035] px-4 py-3 text-left transition hover:bg-black/[0.07] dark:bg-white/[0.05] dark:hover:bg-white/[0.09]" @click="selectResource(file.downloadUrl)">
                <span class="min-w-0">
                  <span class="block truncate text-sm text-gray-900 dark:text-white" :title="file.originalFilename">{{ file.originalFilename }}</span>
                  <span class="block text-xs text-muted">{{ Math.round(file.fileSize / 1024) }} KB</span>
                </span>
                <span class="shrink-0 text-xs text-muted">选择</span>
              </button>
            </div>

            <p v-else class="py-12 text-center text-sm text-muted">暂无可选资源</p>

            <div v-if="hasMore" class="flex justify-center pt-5">
              <button type="button" class="surface-button-secondary px-5 py-2 text-sm" :disabled="loadingMore" @click="loadResources(true)">
                {{ loadingMore ? '加载中' : '加载更多' }}
              </button>
            </div>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>
