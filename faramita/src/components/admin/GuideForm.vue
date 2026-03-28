<script setup lang="ts">
import type { GuideFormModel } from '@/types/guide'

const form = defineModel<GuideFormModel>({ required: true })

defineProps<{
  title: string
  description: string
  submitLabel: string
  submitting?: boolean
  fieldErrors?: Record<string, string>
}>()

defineEmits<{
  submit: []
}>()
</script>

<template>
  <section class="max-w-5xl mx-auto px-6 py-10">
    <div class="mb-8">
      <p class="text-xs uppercase tracking-[0.3em] text-theme-subtle mb-3">Guide Editor</p>
      <h1 class="font-heading text-3xl text-gray-900 dark:text-white mb-3">{{ title }}</h1>
      <p class="text-sm text-theme-muted">{{ description }}</p>
    </div>

    <form class="grid gap-8" @submit.prevent="$emit('submit')">
      <div class="surface-panel grid gap-6 rounded-3xl p-6 md:p-8">
        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">slug</span>
            <input v-model="form.slug" type="text" class="surface-input" placeholder="例如 worlds" />
            <span v-if="fieldErrors?.slug" class="text-xs text-rose-500">{{ fieldErrors.slug }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">状态</span>
            <select v-model="form.status" class="surface-input">
              <option value="DRAFT">DRAFT</option>
              <option value="PUBLISHED">PUBLISHED</option>
            </select>
            <span v-if="fieldErrors?.status" class="text-xs text-rose-500">{{ fieldErrors.status }}</span>
          </label>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">标题</span>
            <input v-model="form.title" type="text" class="surface-input" placeholder="中文标题" />
            <span v-if="fieldErrors?.title" class="text-xs text-rose-500">{{ fieldErrors.title }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">副标题</span>
            <input v-model="form.subtitle" type="text" class="surface-input" placeholder="英文副标题" />
            <span v-if="fieldErrors?.subtitle" class="text-xs text-rose-500">{{ fieldErrors.subtitle }}</span>
          </label>
        </div>

        <label class="grid gap-2">
          <span class="text-sm font-medium text-gray-700 dark:text-gray-200">简介</span>
          <textarea v-model="form.description" rows="3" class="surface-input" placeholder="用于首页卡片的一句话简介" />
          <span v-if="fieldErrors?.description" class="text-xs text-rose-500">{{ fieldErrors.description }}</span>
        </label>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">Logo URL</span>
            <input v-model="form.logoUrl" type="url" class="surface-input" placeholder="https://..." />
            <span v-if="fieldErrors?.logoUrl" class="text-xs text-rose-500">{{ fieldErrors.logoUrl }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">排序值</span>
            <input v-model.number="form.sortOrder" type="number" min="0" class="surface-input" />
            <span v-if="fieldErrors?.sortOrder" class="text-xs text-rose-500">{{ fieldErrors.sortOrder }}</span>
          </label>
        </div>
      </div>

      <div class="surface-panel grid gap-6 rounded-3xl p-6 md:p-8">
        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">下载链接</span>
            <input v-model="form.downloadUrl" type="url" class="surface-input" placeholder="https://..." />
            <span v-if="fieldErrors?.downloadUrl" class="text-xs text-rose-500">{{ fieldErrors.downloadUrl }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">下载按钮文案</span>
            <input v-model="form.downloadLabel" type="text" class="surface-input" placeholder="下载 XXX" />
            <span v-if="fieldErrors?.downloadLabel" class="text-xs text-rose-500">{{ fieldErrors.downloadLabel }}</span>
          </label>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">外链地址</span>
            <input v-model="form.webVersionUrl" type="url" class="surface-input" placeholder="https://..." />
            <span v-if="fieldErrors?.webVersionUrl" class="text-xs text-rose-500">{{ fieldErrors.webVersionUrl }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">外链按钮文案</span>
            <input v-model="form.webVersionLabel" type="text" class="surface-input" placeholder="前往网页版" />
            <span v-if="fieldErrors?.webVersionLabel" class="text-xs text-rose-500">{{ fieldErrors.webVersionLabel }}</span>
          </label>
        </div>
      </div>

      <div class="surface-panel grid gap-2 rounded-3xl p-6 md:p-8">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-200">Markdown 内容</span>
        <textarea v-model="form.markdownContent" rows="18" class="surface-input px-4 py-4 font-mono text-sm" placeholder="# 项目介绍" />
        <span v-if="fieldErrors?.markdownContent" class="text-xs text-rose-500">{{ fieldErrors.markdownContent }}</span>
      </div>

      <div class="flex flex-col sm:flex-row gap-4 justify-end">
        <RouterLink to="/admin/guides" class="surface-button-secondary">
          返回列表
        </RouterLink>
        <button type="submit" class="surface-button-primary px-6 py-3 text-sm font-medium" :disabled="submitting">
          {{ submitting ? '提交中...' : submitLabel }}
        </button>
      </div>
    </form>
  </section>
</template>
