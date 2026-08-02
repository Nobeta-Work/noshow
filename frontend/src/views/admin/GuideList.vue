<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RefreshCw, SquarePen } from 'lucide-vue-next'
import { getAdminGuides } from '@/api/guides'
import { ApiError } from '@/types/api'
import type { GuideAdminListItem, GuideStatus } from '@/types/guide'

const guides = ref<GuideAdminListItem[]>([])
const loading = ref(false)
const errorMessage = ref('')

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

async function loadGuides() {
  loading.value = true
  errorMessage.value = ''

  try {
    guides.value = await getAdminGuides()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : 'GUIDE 列表加载失败'
  } finally {
    loading.value = false
  }
}

function formatDate(value: string) {
  return value ? dateFormatter.format(new Date(value)) : '-'
}

function statusClass(status: GuideStatus) {
  if (status === 'PUBLISH') return 'bg-emerald-500/10 text-emerald-500'
  if (status === 'REDIRECT') return 'bg-sky-500/10 text-sky-500'
  return 'bg-amber-500/10 text-amber-500'
}

onMounted(loadGuides)
</script>

<template>
  <section class="max-w-7xl mx-auto px-6 py-10">
    <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-8">
      <div>
        <h1 class="font-heading text-3xl text-gray-900 dark:text-white">GUIDE 管理</h1>
      </div>

      <div class="flex flex-wrap gap-3">
        <button type="button" class="surface-button-secondary gap-2 px-5 py-3" :disabled="loading" @click="loadGuides">
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          刷新
        </button>

        <RouterLink to="/admin/guides/new" class="surface-button-primary px-5 py-3 text-sm font-medium">
          新建 GUIDE
        </RouterLink>
      </div>
    </div>

    <p v-if="errorMessage" class="mb-6 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
      {{ errorMessage }}
    </p>

    <div class="surface-panel overflow-hidden rounded-[2rem]">
      <div class="grid grid-cols-[1.6fr_1fr_0.9fr_1fr_auto] gap-4 px-6 py-4 text-xs uppercase tracking-[0.2em] text-subtle border-b border-black/5">
        <span>标题</span>
        <span>Slug</span>
        <span>状态</span>
        <span>更新时间</span>
        <span class="text-right">操作</span>
      </div>

      <div v-if="loading" class="px-6 py-12 text-sm text-muted">
        正在加载 GUIDE 列表...
      </div>

      <div v-else-if="guides.length === 0" class="px-6 py-12 text-sm text-muted">
        当前还没有 GUIDE，先创建第一个项目吧。
      </div>

      <div v-else class="divide-y divide-black/5">
        <article v-for="guide in guides" :key="guide.id" class="grid grid-cols-1 gap-3 px-6 py-5 md:grid-cols-[1.6fr_1fr_0.9fr_1fr_auto] md:items-center">
          <div>
            <h2 class="truncate text-base text-gray-900 dark:text-white" :title="guide.title">{{ guide.title }}</h2>
          </div>
          <p class="text-sm text-muted">{{ guide.slug }}</p>
          <p class="text-sm">
            <span class="inline-flex rounded-full px-3 py-1 text-xs tracking-[0.18em] uppercase" :class="statusClass(guide.status)">
              {{ guide.status }}
            </span>
          </p>
          <p class="text-sm text-muted">{{ formatDate(guide.updatedAt) }}</p>
          <div class="flex justify-end">
            <RouterLink :to="`/admin/guides/${guide.id}/edit`" class="surface-button-secondary gap-2 px-4 py-2">
              <SquarePen class="w-4 h-4" />
              编辑
            </RouterLink>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
