<script setup lang="ts">
import { computed } from 'vue'
import type { GuideFormModel } from '@/types/guide'
import MediaUrlField from '@/components/admin/MediaUrlField.vue'

const form = defineModel<GuideFormModel>({ required: true })
const isRedirect = computed(() => form.value.status === 'REDIRECT')

defineProps<{
  title: string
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
      <h1 class="font-heading text-3xl text-gray-900 dark:text-white">{{ title }}</h1>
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
              <option value="PUBLISH">PUBLISH</option>
              <option value="REDIRECT">REDIRECT</option>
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
          <MediaUrlField
            v-model="form.logoUrl"
            label="Logo URL"
            kind="image"
            placeholder="上传、从画廊选择或直接填写 URL"
            :error="fieldErrors?.logoUrl"
          />

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">排序值</span>
            <input v-model.number="form.sortOrder" type="number" min="0" class="surface-input" />
            <span v-if="fieldErrors?.sortOrder" class="text-xs text-rose-500">{{ fieldErrors.sortOrder }}</span>
          </label>
        </div>
      </div>

      <div class="surface-panel grid gap-6 rounded-3xl p-6 md:p-8">
        <p v-if="isRedirect" class="text-sm text-muted">
          REDIRECT 状态会在列表页直接跳转到主链接，其他详情字段不会保存。
        </p>

        <div class="grid gap-6 md:grid-cols-2">
          <MediaUrlField
            v-model="form.mainUrl"
            label="主链接 URL"
            kind="file"
            placeholder="上传、从文件库选择或直接填写 URL"
            :error="fieldErrors?.mainUrl"
          />

          <label v-if="!isRedirect" class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">主链接文案</span>
            <input v-model="form.mainLabel" type="text" class="surface-input" placeholder="前往主链接" />
            <span v-if="fieldErrors?.mainLabel" class="text-xs text-rose-500">{{ fieldErrors.mainLabel }}</span>
          </label>
        </div>

        <div v-if="!isRedirect" class="grid gap-6 md:grid-cols-2">
          <MediaUrlField
            v-model="form.subUrl"
            label="副链接 URL"
            kind="file"
            placeholder="上传、从文件库选择或直接填写 URL"
            :error="fieldErrors?.subUrl"
          />

          <label class="grid gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-200">副链接文案</span>
            <input v-model="form.subLabel" type="text" class="surface-input" placeholder="更多信息" />
            <span v-if="fieldErrors?.subLabel" class="text-xs text-rose-500">{{ fieldErrors.subLabel }}</span>
          </label>
        </div>
      </div>

      <div v-if="!isRedirect" class="surface-panel grid gap-2 rounded-3xl p-6 md:p-8">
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
