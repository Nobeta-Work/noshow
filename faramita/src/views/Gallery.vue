<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { getPublicGalleryImages } from '@/api/media'

const images = ref<GalleryImageListItem[]>([])
const loading = ref(false)
const errorMessage = ref('')

const sortedImages = computed(() => images.value.slice().sort((a, b) => b.id - a.id))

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

onMounted(loadImages)
</script>

<template>
  <section class="max-w-7xl mx-auto px-6 py-10">
    <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-8">
      <div>
        <p class="text-xs uppercase tracking-[0.3em] text-subtle mb-3">Gallery</p>
        <h1 class="font-heading text-3xl text-gray-900 dark:text-white mb-3">彼岸画廊</h1>
        <p class="text-sm text-muted">展示所有已上传图片，文件路径统一由 `/gallery/files/...` 提供。</p>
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

    <div v-else-if="sortedImages.length === 0" class="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-10 text-center text-sm text-muted">
      暂无图片
    </div>

    <div v-else class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article
        v-for="image in sortedImages"
        :key="image.id"
        class="overflow-hidden rounded-3xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-[#0f141b]/70 shadow-sm"
      >
        <a :href="image.downloadUrl" target="_blank" rel="noopener noreferrer" class="block">
          <img :src="image.downloadUrl" :alt="image.displayName" class="aspect-square w-full object-cover" loading="lazy" />
        </a>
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
