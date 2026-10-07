<script setup lang="ts">
import { onMounted, ref, nextTick } from 'vue'
import { LoaderCircle, Pencil, RefreshCw, Trash2, Upload } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { deleteAdminImage, getAdminImages, updateImageDisplayName, uploadAdminImage } from '@/api/media'
import { prepareImageUpload } from '@/utils/imageUpload'
import Lightbox from '@/components/Lightbox.vue'

const STORAGE_KEY = 'faramita-webp-enabled'

const images = ref<GalleryImageListItem[]>([])
const loading = ref(false)
const loadingMore = ref(false)
const uploading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const uploadInput = ref<HTMLInputElement | null>(null)
const deletingId = ref<number | null>(null)
const savingId = ref<number | null>(null)
const editingId = ref<number | null>(null)
const editingName = ref('')
const editInput = ref<HTMLInputElement | null>(null)
const lightboxIndex = ref<number | null>(null)
const nextCursor = ref<number | null>(null)
const hasMore = ref(false)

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

async function loadImages(reset = true) {
  if (loading.value || loadingMore.value) return
  reset ? loading.value = true : loadingMore.value = true
  errorMessage.value = ''

  try {
    const page = await getAdminImages(reset ? null : nextCursor.value)
    images.value = reset ? page.items : [...images.value, ...page.items]
    nextCursor.value = page.nextCursor
    hasMore.value = page.hasMore
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '图片列表加载失败'
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

async function handlePickFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.item(0)
  if (!file) return

  uploading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const { uploadFile, width, height } = await prepareImageUpload(file, useWebp.value)
    await uploadAdminImage(uploadFile, width, height)
    successMessage.value = '图片上传成功'
    await loadImages(true)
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
  successMessage.value = ''

  try {
    await deleteAdminImage(id)
    images.value = images.value.filter((img) => img.id !== id)
    successMessage.value = '图片已删除'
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
  successMessage.value = ''
  savingId.value = image.id

  try {
    await updateImageDisplayName(image.id, name)
    image.displayName = name
    successMessage.value = '展示名已保存'
    cancelEdit()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '展示名更新失败'
  } finally {
    savingId.value = null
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

onMounted(() => loadImages(true))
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
        <button type="button" class="surface-button-secondary gap-2 px-5 py-3" :disabled="loading || uploading" @click="loadImages(true)">
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          刷新
        </button>
        <label class="surface-button-primary gap-2 px-5 py-3 text-sm font-medium cursor-pointer" :class="{ 'pointer-events-none opacity-60': uploading }">
          <Upload class="w-4 h-4" />
          上传图片
          <input ref="uploadInput" type="file" accept="image/*,.gif" class="hidden" @change="handlePickFile" />
        </label>
      </div>
    </div>

    <p v-if="uploading" class="mb-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400"><LoaderCircle class="h-4 w-4 animate-spin" />正在处理并上传图片</p>
    <p v-else-if="successMessage" class="mb-6 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400">{{ successMessage }}</p>
    <p v-if="errorMessage" class="mb-6 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">{{ errorMessage }}</p>

    <div v-if="loading" class="text-sm text-muted">正在加载图片...</div>
    <div v-else-if="images.length === 0 && !errorMessage" class="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-10 text-center text-sm text-muted">
      暂无图片
    </div>

    <div v-else-if="images.length" class="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
      <article
        v-for="(image, index) in images"
        :key="image.id"
        class="group relative break-inside-avoid overflow-hidden rounded-2xl"
        @dblclick="openLightbox(index)"
      >
        <img
          :src="image.downloadUrl"
          :alt="image.displayName"
          class="w-full block rounded-2xl cursor-pointer"
          loading="lazy"
          role="button"
          tabindex="0"
          :aria-label="`预览 ${image.displayName}`"
          @pointerup="($event.pointerType === 'touch' || $event.pointerType === 'pen') && openLightbox(index)"
          @keydown.enter="openLightbox(index)"
          @keydown.space.prevent="openLightbox(index)"
        />

        <!-- Hover overlay -->
        <div class="pointer-events-none absolute inset-0 flex flex-col justify-end rounded-2xl bg-gradient-to-t from-black/70 via-black/10 to-transparent p-4 opacity-100 transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <div v-if="editingId === image.id" class="pointer-events-auto mb-1 grid min-w-0 gap-2" @dblclick.stop>
            <input
              ref="editInput"
              v-model="editingName"
              class="min-w-0 w-full rounded-lg bg-white/20 px-2.5 py-1 text-sm text-white placeholder:text-white/50 outline-none backdrop-blur-sm"
              @keydown="onEditKeydown($event, image)"
              @click.stop
            />
            <div class="flex gap-2">
              <button class="rounded-lg bg-emerald-500 px-2.5 py-1 text-xs text-white disabled:opacity-60" :disabled="savingId === image.id" @click.stop="saveEdit(image)">{{ savingId === image.id ? '保存中' : '保存' }}</button>
              <button class="rounded-lg bg-white/20 px-2.5 py-1 text-xs text-white/80" :disabled="savingId === image.id" @click.stop="cancelEdit">取消</button>
            </div>
          </div>
          <template v-else>
            <div class="flex min-w-0 items-center gap-2">
              <p class="min-w-0 flex-1 truncate text-sm font-medium text-white" :title="image.displayName">{{ image.displayName }}</p>
              <button class="pointer-events-auto shrink-0 rounded-lg bg-white/10 p-1.5 text-white/70 hover:bg-white/20 hover:text-white" aria-label="编辑展示名" @click.stop="startEdit(image)" @dblclick.stop>
                <Pencil class="w-3 h-3" />
              </button>
            </div>
          </template>
          <p class="text-xs text-white/50">
            {{ image.width ?? '-' }} × {{ image.height ?? '-' }}
            · {{ Math.round(image.fileSize / 1024) }} KB
          </p>
        </div>

        <!-- Delete button -->
        <button
          class="absolute right-3 top-3 rounded-xl bg-rose-500/90 p-2 text-white opacity-100 transition-opacity hover:bg-rose-600 disabled:opacity-50 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
          :disabled="deletingId === image.id"
          @click.stop="handleDelete(image.id)"
          @dblclick.stop
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </article>
    </div>

    <div v-if="hasMore" class="flex justify-center pt-8">
      <button type="button" class="surface-button-secondary gap-2 px-5 py-3 text-sm" :disabled="loadingMore" @click="loadImages(false)">
        <LoaderCircle v-if="loadingMore" class="h-4 w-4 animate-spin" />
        {{ loadingMore ? '加载中' : '加载更多图片' }}
      </button>
    </div>

    <Lightbox
      v-if="lightboxIndex !== null && images[lightboxIndex]"
      :images="images"
      :initial-index="lightboxIndex"
      @close="lightboxIndex = null"
    />
  </section>
</template>
