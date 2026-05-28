<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RefreshCw, Upload } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { getAdminImages, uploadAdminImage } from '@/api/media'
import { convertImageToWebp } from '@/utils/webp'

const images = ref<GalleryImageListItem[]>([])
const loading = ref(false)
const uploading = ref(false)
const errorMessage = ref('')
const uploadInput = ref<HTMLInputElement | null>(null)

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
    const webpFile = await convertImageToWebp(file)
    const { width, height } = await measureImage(webpFile)
    await uploadAdminImage(webpFile, width, height)
    await loadImages()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '图片上传失败'
  } finally {
    uploading.value = false
    if (uploadInput.value) uploadInput.value.value = ''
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
        <p class="text-sm text-muted">上传时自动转成 WebP，最终保存到后端。</p>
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

    <p v-if="errorMessage" class="mb-6 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">{{ errorMessage }}</p>

    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article v-if="loading" class="col-span-full text-sm text-muted">正在加载图片...</article>
      <article v-else-if="images.length === 0" class="col-span-full rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-10 text-center text-sm text-muted">
        暂无图片
      </article>
      <article v-else v-for="image in images" :key="image.id" class="overflow-hidden rounded-3xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-[#0f141b]/70 shadow-sm">
        <img :src="image.downloadUrl" :alt="image.displayName" class="aspect-square w-full object-cover" loading="lazy" />
        <div class="space-y-2 p-4">
          <h2 class="text-sm font-medium text-gray-900 dark:text-white truncate">{{ image.displayName }}</h2>
          <p class="text-xs text-muted truncate">{{ image.originalFilename }}</p>
          <p class="text-xs text-muted">
            {{ image.width ?? '-' }} × {{ image.height ?? '-' }} · {{ Math.round(image.fileSize / 1024) }} KB
          </p>
        </div>
      </article>
    </div>
  </section>
</template>
