<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { getPublicGalleryImages } from '@/api/media'
import Lightbox from '@/components/Lightbox.vue'

const images = ref<GalleryImageListItem[]>([])
const loading = ref(false)
const errorMessage = ref('')
const lightboxIndex = ref<number | null>(null)

async function loadImages() {
  loading.value = true
  errorMessage.value = ''

  try {
    images.value = await getPublicGalleryImages()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '画廊加载失败'
  } finally {
    loading.value = false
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
        <h1 class="font-heading text-3xl text-gray-900 dark:text-white">彼岸画廊</h1>
      </div>

      <button type="button" class="surface-button-secondary gap-2 px-5 py-3" @click="loadImages">
        <RefreshCw class="w-4 h-4" />
        刷新
      </button>
    </div>

    <p v-if="errorMessage" class="mb-6 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
      {{ errorMessage }}
    </p>

    <div v-if="loading" class="text-sm text-muted">正在加载图片...</div>

    <div v-else-if="images.length === 0" class="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-10 text-center text-sm text-muted">
      暂无图片
    </div>

    <div v-else class="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
      <article
        v-for="(image, index) in images"
        :key="image.id"
        class="group relative break-inside-avoid overflow-hidden rounded-2xl cursor-pointer"
        @click="openLightbox(index)"
      >
        <img
          :src="image.downloadUrl"
          :alt="image.displayName"
          class="w-full block rounded-2xl"
          loading="lazy"
        />

        <div class="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <p class="text-sm font-medium text-white truncate">{{ image.displayName }}</p>
          <p class="text-xs text-white/60">
            {{ image.width ?? '-' }} × {{ image.height ?? '-' }}
            · {{ Math.round(image.fileSize / 1024) }} KB
          </p>
        </div>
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