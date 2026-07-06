<script setup lang="ts">
import { onMounted, ref, nextTick } from 'vue'
import { Pencil, RefreshCw, Trash2, Upload } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { deleteAdminImage, getAdminImages, updateImageDisplayName, uploadAdminImage } from '@/api/media'
import { convertImageToWebp } from '@/utils/webp'

const STORAGE_KEY = 'faramita-webp-enabled'

const images = ref<GalleryImageListItem[]>([])
const loading = ref(false)
const uploading = ref(false)
const errorMessage = ref('')
const uploadInput = ref<HTMLInputElement | null>(null)
const deletingId = ref<number | null>(null)
const editingId = ref<number | null>(null)
const editingName = ref('')
const editInput = ref<HTMLInputElement | null>(null)

const useWebp = ref(getSavedWebp())

function getSavedWebp(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored !== null ? stored === 'true' : true
  } catch {
    return true
  }
}

function saveWebp(enabled: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, String(enabled))
  } catch {
    // ignore
  }
}

function toggleWebp() {
  useWebp.value = !useWebp.value
  saveWebp(useWebp.value)
}

async function loadImages() {
  loading.value = true
  errorMessage.value = ''

  try {
    images.value = await getAdminImages()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '图片列表加载失败'
  } finally {
    loading.value = false
  }
}

function measureImage(file: File) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('无法读取图片尺寸'))
    }

    img.src = objectUrl
  })
}

async function handlePickFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.item(0)
  if (!file) return

  uploading.value = true
  errorMessage.value = ''

  try {
    let uploadFile = file
    if (useWebp.value) {
      uploadFile = await convertImageToWebp(file)
    }
    const { width, height } = await measureImage(uploadFile)
    await uploadAdminImage(uploadFile, width, height)
    await loadImages()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '图片上传失败'
  } finally {
    uploading.value = false
    if (uploadInput.value) uploadInput.value.value = ''
  }
}

async function handleDelete(id: number) {
  if (deletingId.value !== null) return
  if (!confirm('确定要删除这张图片吗？此操作不可撤销。')) return

  deletingId.value = id
  errorMessage.value = ''

  try {
    await deleteAdminImage(id)
    images.value = images.value.filter((img) => img.id !== id)
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '图片删除失败'
  } finally {
    deletingId.value = null
  }
}

function startEdit(image: GalleryImageListItem) {
  editingId.value = image.id
  editingName.value = image.displayName
  nextTick(() => {
    editInput.value?.focus()
  })
}

function cancelEdit() {
  editingId.value = null
  editingName.value = ''
}

async function saveEdit(image: GalleryImageListItem) {
  const name = editingName.value.trim()
  if (!name || name === image.displayName) {
    cancelEdit()
    return
  }

  errorMessage.value = ''

  try {
    await updateImageDisplayName(image.id, name)
    image.displayName = name
    cancelEdit()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '展示名更新失败'
  }
}

function onEditKeydown(event: KeyboardEvent, image: GalleryImageListItem) {
  if (event.key === 'Enter') {
    saveEdit(image)
  } else if (event.key === 'Escape') {
    cancelEdit()
  }
}

onMounted(loadImages)
</script>

<template>
  <section class="max-w-7xl mx-auto px-6 py-10">
    <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-8">
      <div>
        <p class="text-xs uppercase tracking-[0.3em] text-subtle mb-3">Image Manager</p>
        <h1 class="font-heading text-3xl text-gray-900 dark:text-white mb-3">图片管理</h1>
        <p class="text-sm text-muted">
          上传时
          <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <span class="relative">
              <input type="checkbox" class="peer sr-only" :checked="useWebp" @change="toggleWebp" />
              <span class="block h-5 w-9 rounded-full bg-black/15 dark:bg-white/15 transition peer-checked:bg-emerald-500" />
              <span class="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
            </span>
            <span :class="useWebp ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted'">自动转 WebP</span>
          </label>
          ，最终保存到后端。
        </p>
      </div>

      <div class="flex flex-wrap gap-3">
        <button type="button" class="surface-button-secondary gap-2 px-5 py-3" @click="loadImages">
          <RefreshCw class="w-4 h-4" />
          刷新
        </button>
        <label class="surface-button-primary gap-2 px-5 py-3 text-sm font-medium cursor-pointer">
          <Upload class="w-4 h-4" />
          上传图片
          <input ref="uploadInput" type="file" accept="image/*,.gif" class="hidden" @change="handlePickFile" />
        </label>
      </div>
    </div>

    <p v-if="uploading" class="mb-6 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400">正在上传...</p>
    <p v-if="errorMessage" class="mb-6 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">{{ errorMessage }}</p>

    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article v-if="loading" class="col-span-full text-sm text-muted">正在加载图片...</article>
      <article v-else-if="images.length === 0" class="col-span-full rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-10 text-center text-sm text-muted">
        暂无图片
      </article>
      <article v-else v-for="image in images" :key="image.id" class="group relative overflow-hidden rounded-3xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-[#0f141b]/70 shadow-sm">
        <img :src="image.downloadUrl" :alt="image.displayName" class="aspect-square w-full object-cover" loading="lazy" />
        <div class="space-y-2 p-4">
          <div v-if="editingId === image.id" class="flex items-center gap-2">
            <input
              ref="editInput"
              v-model="editingName"
              class="w-full rounded-xl border border-black/10 dark:border-white/10 bg-transparent px-3 py-1.5 text-sm text-gray-900 dark:text-white outline-none focus:border-emerald-500"
              @keydown="onEditKeydown($event, image)"
            />
            <button class="shrink-0 rounded-xl bg-emerald-500 px-2.5 py-1 text-xs text-white" @click="saveEdit(image)">保存</button>
            <button class="shrink-0 rounded-xl bg-black/5 dark:bg-white/10 px-2.5 py-1 text-xs text-muted" @click="cancelEdit">取消</button>
          </div>
          <h2 v-else class="text-sm font-medium text-gray-900 dark:text-white truncate flex items-center gap-1">
            {{ image.displayName }}
            <button class="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-muted hover:text-gray-700 dark:hover:text-white" @click="startEdit(image)">
              <Pencil class="w-3.5 h-3.5" />
            </button>
          </h2>
          <p class="text-xs text-muted truncate">{{ image.originalFilename }}</p>
          <p class="text-xs text-muted">
            {{ image.width ?? '-' }} × {{ image.height ?? '-' }} · {{ Math.round(image.fileSize / 1024) }} KB
          </p>
        </div>
        <button
          class="absolute top-3 right-3 rounded-xl bg-rose-500/90 p-2 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-600 disabled:opacity-50"
          :disabled="deletingId === image.id"
          @click="handleDelete(image.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </article>
    </div>
  </section>
</template>