<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { LoaderCircle, RefreshCw, Trash2, Upload } from 'lucide-vue-next'
import { ApiError } from '@/types/api'
import type { StoredFileListItem } from '@/types/media'
import { getAdminFiles, uploadAdminFile, deleteAdminFile } from '@/api/media'

const files = ref<StoredFileListItem[]>([])
const loading = ref(false)
const loadingMore = ref(false)
const uploading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const uploadInput = ref<HTMLInputElement | null>(null)
const deletingId = ref<number | null>(null)
const nextCursor = ref<number | null>(null)
const hasMore = ref(false)

async function loadFiles(reset = true) {
  if (loading.value || loadingMore.value) return
  reset ? loading.value = true : loadingMore.value = true
  errorMessage.value = ''

  try {
    const page = await getAdminFiles(reset ? null : nextCursor.value)
    files.value = reset ? page.items : [...files.value, ...page.items]
    nextCursor.value = page.nextCursor
    hasMore.value = page.hasMore
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '文件列表加载失败'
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
    await uploadAdminFile(file)
    successMessage.value = '文件上传成功'
    await loadFiles(true)
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '文件上传失败'
  } finally {
    uploading.value = false
    if (uploadInput.value) uploadInput.value.value = ''
  }
}

async function handleDelete(id: number) {
  if (deletingId.value !== null) return
  if (!confirm('确定要删除这个文件吗？此操作不可撤销。')) return

  deletingId.value = id
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await deleteAdminFile(id)
    files.value = files.value.filter((f) => f.id !== id)
    successMessage.value = '文件已删除'
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '文件删除失败'
  } finally {
    deletingId.value = null
  }
}

onMounted(() => loadFiles(true))
</script>

<template>
  <section class="max-w-7xl mx-auto px-6 py-10">
    <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-8">
      <div>
        <h1 class="font-heading text-3xl text-gray-900 dark:text-white">文件管理</h1>
      </div>

      <div class="flex flex-wrap gap-3">
        <button type="button" class="surface-button-secondary gap-2 px-5 py-3" :disabled="loading || uploading" @click="loadFiles(true)">
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          刷新
        </button>
        <label class="surface-button-primary gap-2 px-5 py-3 text-sm font-medium cursor-pointer" :class="{ 'pointer-events-none opacity-60': uploading }">
          <Upload class="w-4 h-4" />
          上传文件
          <input ref="uploadInput" type="file" class="hidden" @change="handlePickFile" />
        </label>
      </div>
    </div>

    <p v-if="uploading" class="mb-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400"><LoaderCircle class="h-4 w-4 animate-spin" />正在上传文件</p>
    <p v-else-if="successMessage" class="mb-6 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400">{{ successMessage }}</p>
    <p v-if="errorMessage" class="mb-6 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">{{ errorMessage }}</p>

    <div class="surface-panel overflow-hidden rounded-[2rem]">
      <div v-if="loading" class="px-6 py-12 text-sm text-muted">正在加载文件...</div>
      <div v-else-if="files.length === 0 && !errorMessage" class="px-6 py-12 text-sm text-muted">暂无文件</div>
      <div v-else-if="files.length" class="divide-y divide-black/5">
        <article
          v-for="file in files"
          :key="file.id"
          class="grid min-w-0 gap-3 px-6 py-5 md:grid-cols-[minmax(0,1.8fr)_0.6fr_0.8fr_auto] md:items-center"
        >
          <div class="min-w-0">
            <h2 class="truncate text-base text-gray-900 dark:text-white" :title="file.originalFilename">{{ file.originalFilename }}</h2>
            <p class="truncate text-xs text-muted" :title="file.contentType">{{ file.contentType }}</p>
          </div>
          <p class="text-sm text-muted">{{ file.extension ?? '-' }}</p>
          <p class="text-sm text-muted">{{ Math.round(file.fileSize / 1024) }} KB</p>
          <div class="flex shrink-0 justify-end gap-2">
            <a :href="file.downloadUrl" class="surface-button-secondary whitespace-nowrap px-4 py-2 text-sm" target="_blank" rel="noopener noreferrer">下载</a>
            <button
              class="surface-button-secondary px-3 py-2 text-sm text-rose-500 hover:bg-rose-500/10 disabled:opacity-50"
              :disabled="deletingId === file.id"
              @click="handleDelete(file.id)"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </article>
      </div>
    </div>

    <div v-if="hasMore" class="flex justify-center pt-8">
      <button type="button" class="surface-button-secondary gap-2 px-5 py-3 text-sm" :disabled="loadingMore" @click="loadFiles(false)">
        <LoaderCircle v-if="loadingMore" class="h-4 w-4 animate-spin" />
        {{ loadingMore ? '加载中' : '加载更多文件' }}
      </button>
    </div>
  </section>
</template>
