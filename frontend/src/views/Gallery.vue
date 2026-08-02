<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { LoaderCircle, RefreshCw } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { getPublicGalleryImages } from '@/api/media'
import Lightbox from '@/components/Lightbox.vue'

const PAGE_SIZE = 24
const images = ref<GalleryImageListItem[]>([])
const loading = ref(false)
const loadingMore = ref(false)
const hasMore = ref(false)
const nextCursor = ref<number | null>(null)
const errorMessage = ref('')
const lightboxIndex = ref<number | null>(null)
const loadSentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

async function loadImages(reset = false) {
  if (loading.value || loadingMore.value) return
  reset ? loading.value = true : loadingMore.value = true
  errorMessage.value = ''
  if (reset) {
    nextCursor.value = null
  }

  try {
    const page = await getPublicGalleryImages(reset ? null : nextCursor.value, PAGE_SIZE)
    images.value = reset ? page.items : [...images.value, ...page.items]
    nextCursor.value = page.nextCursor
    hasMore.value = page.hasMore
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '画廊加载失败'
  } finally {
    loading.value = false
    loadingMore.value = false
    await nextTick()
    observeSentinel()
  }
}

function observeSentinel() {
  observer?.disconnect()
  if (errorMessage.value || !hasMore.value || !loadSentinel.value) return
  observer = new IntersectionObserver((entries) => {
    if (entries[0]?.isIntersecting) void loadImages(false)
  }, { rootMargin: '500px 0px' })
  observer.observe(loadSentinel.value)
}

function refresh() {
  images.value = []
  hasMore.value = false
  void loadImages(true)
}

function openLightbox(index: number) {
  lightboxIndex.value = index
}

onMounted(() => loadImages(true))
onUnmounted(() => observer?.disconnect())
</script>

<template>
  <section class="mx-auto max-w-7xl px-6 py-10">
    <div class="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <h1 class="font-heading text-3xl text-gray-900 dark:text-white">彼岸画廊</h1>

      <button type="button" class="surface-button-secondary gap-2 px-5 py-3" :disabled="loading || loadingMore" @click="refresh">
        <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" />
        刷新
      </button>
    </div>

    <div v-if="errorMessage" class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
      <span>{{ errorMessage }}</span>
      <button type="button" class="font-medium underline underline-offset-4" @click="loadImages(images.length === 0)">重试</button>
    </div>

    <div v-if="loading" class="columns-2 gap-4 space-y-4 md:columns-3 lg:columns-4" aria-label="正在加载图片">
      <div v-for="height in [180, 260, 210, 300, 240, 190, 280, 220]" :key="height" class="break-inside-avoid animate-pulse rounded-2xl bg-black/5 dark:bg-white/5" :style="{ height: `${height}px` }" />
    </div>

    <div v-else-if="images.length === 0 && !errorMessage" class="rounded-3xl border border-dashed border-black/10 p-10 text-center text-sm text-muted dark:border-white/10">
      暂无图片
    </div>

    <div v-else-if="images.length" class="columns-2 gap-4 space-y-4 md:columns-3 lg:columns-4">
      <article
        v-for="(image, index) in images"
        :key="image.id"
        class="group relative break-inside-avoid cursor-pointer overflow-hidden rounded-2xl bg-black/5 dark:bg-white/5"
        @click="openLightbox(index)"
      >
        <img :src="image.downloadUrl" :alt="image.displayName" :width="image.width ?? undefined" :height="image.height ?? undefined" class="block h-auto w-full rounded-2xl" loading="lazy" decoding="async" />

        <div class="absolute inset-0 flex flex-col justify-end rounded-2xl bg-gradient-to-t from-black/70 via-black/10 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
          <p class="truncate text-sm font-medium text-white" :title="image.displayName">{{ image.displayName }}</p>
          <p class="text-xs text-white/60">
            {{ image.width ?? '-' }} × {{ image.height ?? '-' }} · {{ Math.round(image.fileSize / 1024) }} KB
          </p>
        </div>
      </article>
    </div>

    <div v-if="hasMore" ref="loadSentinel" class="flex min-h-28 items-center justify-center text-sm text-muted" aria-live="polite">
      <span v-if="loadingMore" class="inline-flex items-center gap-2"><LoaderCircle class="h-4 w-4 animate-spin" />正在载入更多图片</span>
      <button v-else type="button" class="surface-button-secondary px-5 py-2 text-sm" @click="loadImages(false)">加载更多</button>
    </div>
    <p v-else-if="images.length" class="py-8 text-center text-xs text-subtle">已加载全部图片</p>

    <Lightbox
      v-if="lightboxIndex !== null && images[lightboxIndex]"
      :images="images"
      :initial-index="lightboxIndex"
      @close="lightboxIndex = null"
    />
  </section>
</template>
