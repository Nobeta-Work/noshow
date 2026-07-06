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
      <p class="text-xs uppercase tracking-[0.3em] text-subtle mb-3">Guide Editor</p>
      <h1 class="font-heading text-3xl text-gray-900 dark:text-white mb-3">{{ title }}</h1>
      <p class="text-sm text-muted">{{ description }}</p>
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
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">主链接类型</span>
            <select v-model="form.mainActionType" class="surface-input">
              <option value="EXTERNAL_URL">EXTERNAL_URL</option>
              <option value="FILE">FILE</option>
            </select>
            <span v-if="fieldErrors?.mainActionType" class="text-xs text-rose-500">{{ fieldErrors.mainActionType }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">主链接地址</span>
            <input v-model="form.mainExternalUrl" type="text" class="surface-input" placeholder="/api/files/2/download 或 https://..." />
            <span v-if="fieldErrors?.mainExternalUrl" class="text-xs text-rose-500">{{ fieldErrors.mainExternalUrl }}</span>
          </label>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">主链接文案</span>
            <input v-model="form.mainLinkLabel" type="text" class="surface-input" placeholder="前往主链接" />
            <span v-if="fieldErrors?.mainLinkLabel" class="text-xs text-rose-500">{{ fieldErrors.mainLinkLabel }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">主文件 ID</span>
            <input v-model.number="form.mainFileId" type="number" min="0" class="surface-input" placeholder="可选" />
            <span v-if="fieldErrors?.mainFileId" class="text-xs text-rose-500">{{ fieldErrors.mainFileId }}</span>
          </label>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">副链接类型</span>
            <select v-model="form.secondaryActionType" class="surface-input">
              <option value="EXTERNAL_URL">EXTERNAL_URL</option>
              <option value="FILE">FILE</option>
            </select>
            <span v-if="fieldErrors?.secondaryActionType" class="text-xs text-rose-500">{{ fieldErrors.secondaryActionType }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">副链接地址</span>
            <input v-model="form.secondaryExternalUrl" type="text" class="surface-input" placeholder="/guide/... 或 https://..." />
            <span v-if="fieldErrors?.secondaryExternalUrl" class="text-xs text-rose-500">{{ fieldErrors.secondaryExternalUrl }}</span>
          </label>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">副链接文案</span>
            <input v-model="form.secondaryLinkLabel" type="text" class="surface-input" placeholder="前往副链接" />
            <span v-if="fieldErrors?.secondaryLinkLabel" class="text-xs text-rose-500">{{ fieldErrors.secondaryLinkLabel }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">副文件 ID</span>
            <input v-model.number="form.secondaryFileId" type="number" min="0" class="surface-input" placeholder="可选" />
            <span v-if="fieldErrors?.secondaryFileId" class="text-xs text-rose-500">{{ fieldErrors.secondaryFileId }}</span>
          </label>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">下载地址</span>
            <input v-model="form.downloadUrl" type="text" class="surface-input" placeholder="/downloads/..." />
            <span v-if="fieldErrors?.downloadUrl" class="text-xs text-rose-500">{{ fieldErrors.downloadUrl }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">下载文案</span>
            <input v-model="form.downloadLabel" type="text" class="surface-input" placeholder="下载 Faramita Worlds 安装包" />
            <span v-if="fieldErrors?.downloadLabel" class="text-xs text-rose-500">{{ fieldErrors.downloadLabel }}</span>
          </label>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">网页版地址</span>
            <input v-model="form.webVersionUrl" type="text" class="surface-input" placeholder="/guide/... 或 https://..." />
            <span v-if="fieldErrors?.webVersionUrl" class="text-xs text-rose-500">{{ fieldErrors.webVersionUrl }}</span>
          </label>

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">网页版文案</span>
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
