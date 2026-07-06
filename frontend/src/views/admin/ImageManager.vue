<script setup lang="ts">
import { onMounted, ref, nextTick } from 'vue'
import { Pencil, RefreshCw, Trash2, Upload } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { deleteAdminImage, getAdminImages, updateImageDisplayName, uploadAdminImage } from '@/api/media'
import { convertImageToWebp } from '@/utils/webp'
import Lightbox from '@/components/Lightbox.vue'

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
const lightboxIndex = ref<number | null>(null)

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

function openLightbox(index: number) {
  lightboxIndex.value = index
}

onMounted(loadImages)
</script>

<template>
  <section class="max-w-7xl mx-auto px-6 py-10">
    <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-8">
      <div>
        <h1 class="font-heading text-3xl text-gray-900 dark:text-white mb-3">图片管理</h1>
        <p class="text-sm text-muted">
          <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <span class="relative">
              <input type="checkbox" class="peer sr-only" :checked="useWebp" @change="toggleWebp" />
              <span class="block h-5 w-9 rounded-full bg-black/15 dark:bg-white/15 transition peer-checked:bg-emerald-500" />
              <span class="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
            </span>
            <span :class="useWebp ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted'">自动转 WebP</span>
          </label>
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

    <div v-if="loading" class="text-sm text-muted">正在加载图片...</div>
    <div v-else-if="images.length === 0" class="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-10 text-center text-sm text-muted">
      暂无图片
    </div>

    <div v-else class="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
      <article
        v-for="(image, index) in images"
        :key="image.id"
        class="group relative break-inside-avoid overflow-hidden rounded-2xl"
      >
        <img
          :src="image.downloadUrl"
          :alt="image.displayName"
          class="w-full block rounded-2xl cursor-pointer"
          loading="lazy"
          @click="openLightbox(index)"
        />

        <!-- Hover overlay -->
        <div class="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <div v-if="editingId === image.id" class="flex items-center gap-2 mb-1">
            <input
              ref="editInput"
              v-model="editingName"
              class="w-full rounded-lg bg-white/20 px-2.5 py-1 text-sm text-white placeholder:text-white/50 outline-none backdrop-blur-sm"
              @keydown="onEditKeydown($event, image)"
              @click.stop
            />
            <button class="shrink-0 rounded-lg bg-emerald-500 px-2 py-1 text-xs text-white" @click.stop="saveEdit(image)">保存</button>
            <button class="shrink-0 rounded-lg bg-white/20 px-2 py-1 text-xs text-white/80" @click.stop="cancelEdit">取消</button>
          </div>
          <template v-else>
            <p class="text-sm font-medium text-white truncate flex items-center gap-1">
              {{ image.displayName }}
              <button class="shrink-0 text-white/60 hover:text-white" @click.stop="startEdit(image)">
                <Pencil class="w-3 h-3" />
              </button>
            </p>
          </template>
          <p class="text-xs text-white/50">
            {{ image.width ?? '-' }} × {{ image.height ?? '-' }}
            · {{ Math.round(image.fileSize / 1024) }} KB
          </p>
        </div>

        <!-- Delete button -->
        <button
          class="absolute top-3 right-3 rounded-xl bg-rose-500/90 p-2 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-600 disabled:opacity-50"
          :disabled="deletingId === image.id"
          @click.stop="handleDelete(image.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </article>
    </div>

    <Lightbox
      v-if="lightboxIndex !== null && images[lightboxIndex]"
      :images="images"
      :initial-index="lightboxIndex"
      @close="lightboxIndex = null"
    />
  </section>
</template>