<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import GuideForm from '@/components/admin/GuideForm.vue'
import { createAdminGuide } from '@/api/guides'
import { ApiError } from '@/types/api'
import { createEmptyGuideForm, toGuideUpsertRequest } from '@/types/guide'

const router = useRouter()

const form = ref(createEmptyGuideForm())
const submitting = ref(false)
const errorMessage = ref('')
const fieldErrors = ref<Record<string, string>>({})

async function handleSubmit() {
  submitting.value = true
  errorMessage.value = ''
  fieldErrors.value = {}

  try {
    const guide = await createAdminGuide(toGuideUpsertRequest(form.value))
    await router.push(`/admin/guides/${guide.id}/edit`)
  } catch (error) {
    if (error instanceof ApiError) {
      errorMessage.value = error.message
      fieldErrors.value = error.fieldErrors ?? {}
    } else {
      errorMessage.value = 'GUIDE 创建失败，请稍后再试'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <p v-if="errorMessage" class="max-w-5xl mx-auto mt-8 px-6 rounded-2xl bg-rose-500/10 py-3 text-sm text-rose-500">
      {{ errorMessage }}
    </p>

    <GuideForm
      v-model="form"
      title="新建 GUIDE"
      description="填写基础信息后即可创建新的 GUIDE 项目。"
      submit-label="创建 GUIDE"
      :submitting="submitting"
      :field-errors="fieldErrors"
      @submit="handleSubmit"
    />
  </div>
</template>
