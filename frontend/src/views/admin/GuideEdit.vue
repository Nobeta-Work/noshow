<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import GuideForm from '@/components/admin/GuideForm.vue'
import { getAdminGuideDetail, updateAdminGuide } from '@/api/guides'
import { ApiError } from '@/types/api'
import { createEmptyGuideForm, toGuideFormModel, toGuideUpsertRequest } from '@/types/guide'

const route = useRoute()

const loading = ref(true)
const ready = ref(false)
const submitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const fieldErrors = ref<Record<string, string>>({})
const form = ref(createEmptyGuideForm())

const guideId = Number(route.params.id)

async function loadGuide() {
  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const guide = await getAdminGuideDetail(guideId)
    form.value = toGuideFormModel(guide)
    ready.value = true
  } catch (error) {
    ready.value = false
    errorMessage.value = error instanceof ApiError ? error.message : 'GUIDE 加载失败'
  } finally {
    loading.value = false
  }
}

async function handleSubmit() {
  submitting.value = true
  errorMessage.value = ''
  successMessage.value = ''
  fieldErrors.value = {}

  try {
    await updateAdminGuide(guideId, toGuideUpsertRequest(form.value))
    successMessage.value = 'GUIDE 已保存'
  } catch (error) {
    if (error instanceof ApiError) {
      errorMessage.value = error.message
      fieldErrors.value = error.fieldErrors ?? {}
    } else {
      errorMessage.value = 'GUIDE 保存失败'
    }
  } finally {
    submitting.value = false
  }
}

onMounted(loadGuide)
</script>

<template>
  <section v-if="loading" class="max-w-5xl mx-auto px-6 py-12 text-sm text-muted">
    正在加载 GUIDE...
  </section>

  <section v-else-if="!ready" class="max-w-5xl mx-auto px-6 py-12">
    <div class="rounded-3xl border border-rose-500/20 bg-rose-500/5 p-6 md:p-8">
      <h1 class="font-heading text-2xl text-gray-900 mb-3">GUIDE 加载失败</h1>
      <p class="text-sm text-muted mb-6">{{ errorMessage }}</p>
      <button
        type="button"
        class="surface-button-primary px-5 py-3 text-sm font-medium"
        @click="loadGuide"
      >
        重试
      </button>
    </div>
  </section>

  <div v-else>
    <p v-if="successMessage" class="max-w-5xl mx-auto mt-8 rounded-2xl bg-emerald-500/10 px-6 py-3 text-sm text-emerald-600 dark:text-emerald-400">
      {{ successMessage }}
    </p>
    <p v-if="errorMessage" class="max-w-5xl mx-auto mt-8 px-6 rounded-2xl bg-rose-500/10 py-3 text-sm text-rose-500">
      {{ errorMessage }}
    </p>

    <GuideForm
      v-model="form"
      title="编辑 GUIDE"
      submit-label="保存修改"
      :submitting="submitting"
      :field-errors="fieldErrors"
      @submit="handleSubmit"
    />
  </div>
</template>
