<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { createAdminGuide, getAdminGuideDetail, updateAdminGuide } from '@/api/guides'
import { ApiError } from '@/types/api'
import { createEmptyGuideForm, toGuideFormModel, toGuideUpsertRequest } from '@/types/guide'
import AdminDialog from './AdminDialog.vue'
import MediaUrlField from './MediaUrlField.vue'

const props = defineProps<{ id?: number; withdraw?: boolean }>()
const emit = defineEmits<{ dismiss: []; saved: [title: string] }>()
const form = ref(createEmptyGuideForm())
let original = JSON.stringify(form.value)
const redirect = computed(() => form.value.status === 'REDIRECT')
const loading = ref(false)
const failed = ref(false)
const submitting = ref(false)
const uploading = ref(false)
const busy = computed(() => submitting.value || uploading.value)
const error = ref('')
const errors = ref<Record<string, string>>({})
const confirmDraft = ref(false)
const title = computed(() => confirmDraft.value ? '撤下导航项目' : props.id == null ? '新建导航项目' : '编辑导航项目')

async function load() {
  if (props.id == null) return
  loading.value = true
  failed.value = false
  error.value = ''
  try {
    const detail = await getAdminGuideDetail(props.id)
    form.value = toGuideFormModel(detail)
    if (props.withdraw && detail.status !== 'DRAFT') {
      confirmDraft.value = !!detail.markdownContent?.trim()
      form.value.status = 'DRAFT'
    }
    original = JSON.stringify(form.value)
  } catch (e) {
    failed.value = true
    error.value = e instanceof ApiError ? e.message : '读取导航项目失败'
  } finally {
    loading.value = false
  }
}

function dismiss() {
  if (JSON.stringify(form.value) === original || window.confirm('放弃尚未保存的导航修改？')) {
    emit('dismiss')
  }
}

async function submit() {
  if (busy.value || loading.value || failed.value) return
  submitting.value = true
  error.value = ''
  errors.value = {}
  try {
    const request = toGuideUpsertRequest(form.value)
    const saved = props.id == null ? await createAdminGuide(request) : await updateAdminGuide(props.id, request)
    emit('saved', saved.title)
  } catch (e) {
    confirmDraft.value = false
    error.value = e instanceof ApiError ? e.message : '保存失败，请稍后重试'
    if (e instanceof ApiError) errors.value = e.fieldErrors ?? {}
  } finally {
    submitting.value = false
  }
}
onMounted(load)
</script>

<template>
  <AdminDialog :title="title" :busy="busy" :class="{ compact: confirmDraft }" @dismiss="dismiss">
    <p v-if="loading" class="adm-empty" role="status">正在读取项目资料…</p>
    <div v-else-if="failed" class="adm-empty">
      <p role="alert">{{ error }}</p>
      <button type="button" class="adm-button" @click="load">重试</button>
    </div>
    <form v-else @submit.prevent="submit">
      <p v-if="confirmDraft" class="p-6">将「{{ form.title }}」转为草稿后，首页会移除这个入口。你可以随时编辑并重新发布。</p>
      <fieldset v-else :disabled="submitting || uploading" class="min-w-0">
        <div class="group-fields">
          <h3>项目资料</h3>
          <label class="adm-field">
            标题
            <input v-model="form.title" class="adm-input" required maxlength="100" />
            <small v-if="errors.title">{{ errors.title }}</small>
          </label>
          <label class="adm-field">
            副标题
            <input v-model="form.subtitle" class="adm-input" maxlength="120" />
            <small v-if="errors.subtitle">{{ errors.subtitle }}</small>
          </label>
          <label class="adm-field wide">
            简介
            <textarea v-model="form.description" class="adm-input" rows="2" required maxlength="300" />
            <small v-if="errors.description">{{ errors.description }}</small>
          </label>
          <label class="adm-field">
            路径标识
            <input v-model="form.slug" class="adm-input" required pattern="[a-z0-9\-]{2,64}" maxlength="64" placeholder="例如 notes" />
            <span class="adm-muted">2–64 位小写字母、数字或短横线</span>
            <small v-if="errors.slug">{{ errors.slug }}</small>
          </label>
          <label class="adm-field">
            排序值
            <input v-model.number="form.sortOrder" class="adm-input" type="number" min="0" max="999999" step="1" required />
            <span class="adm-muted">数值越小，首页位置越靠前</span>
            <small v-if="errors.sortOrder">{{ errors.sortOrder }}</small>
          </label>
          <MediaUrlField v-model="form.logoUrl" class="wide" label="图标地址" kind="image" :error="errors.logoUrl" @uploading="uploading = $event" />
        </div>
        <div class="group-fields">
          <h3>发布与链接</h3>
          <label class="adm-field wide">
            发布状态
            <select v-model="form.status" class="adm-input">
              <option value="DRAFT">草稿</option>
              <option value="PUBLISH">已发布 · 展示详情</option>
              <option value="REDIRECT">直达 · 跳转至主链接</option>
            </select>
            <small v-if="errors.status">{{ errors.status }}</small>
          </label>
          <p v-if="redirect" class="adm-muted wide">保存为直达后，将清除主按钮文案、次链接及详情正文。</p>
          <MediaUrlField
            v-model="form.mainUrl" :class="{ wide: redirect }" label="主链接" kind="file" :error="errors.mainUrl"
            :required="redirect" @uploading="uploading = $event"
          />
          <template v-if="!redirect">
            <label class="adm-field">
              主按钮文案
              <input v-model="form.mainLabel" class="adm-input" maxlength="100" />
              <small v-if="errors.mainLabel">{{ errors.mainLabel }}</small>
            </label>
            <MediaUrlField v-model="form.subUrl" label="次链接" kind="file" :error="errors.subUrl" @uploading="uploading = $event" />
            <label class="adm-field">
              次按钮文案
              <input v-model="form.subLabel" class="adm-input" maxlength="100" />
              <small v-if="errors.subLabel">{{ errors.subLabel }}</small>
            </label>
          </template>
        </div>
        <div v-if="!redirect" class="group-fields">
          <h3>详情页</h3>
          <p v-if="withdraw" class="adm-muted wide">撤下为草稿需要正文，保存前首页入口仍可访问。</p>
          <label class="adm-field wide">
            正文 · Markdown
            <textarea v-model="form.markdownContent" required maxlength="50000" class="adm-input font-mono" rows="8" spellcheck="false" />
            <small v-if="errors.markdownContent">{{ errors.markdownContent }}</small>
          </label>
        </div>
      </fieldset>
      <footer>
        <span v-if="error" role="alert" class="adm-error">{{ error }}</span>
        <button type="button" class="adm-button" :disabled="busy" @click="dismiss">取消</button>
        <button class="adm-primary" :disabled="busy">{{ submitting ? '保存中…' : confirmDraft ? '确认撤下' : '保存更改' }}</button>
      </footer>
    </form>
  </AdminDialog>
</template>

<style scoped>
.compact { max-width: 480px; }
.group-fields { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 18px 24px; padding: 22px 28px; }
.group-fields + .group-fields, footer { border-top: 1px solid var(--line); }
h3, .wide { grid-column: 1/-1; }
h3 { font-weight: 500; letter-spacing: .06em; color: var(--gold); }
small { color: var(--adm-danger); font-size: 13px; }
footer {
  display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 12px;
  position: sticky; bottom: 0; background: #0b162efd; padding: 16px 28px;
}
footer span { margin: 0 auto 0 0; }
:deep(:is(input,textarea,select)) { scroll-margin: 100px 0; }
@media (max-width: 640px) {
  .group-fields { grid-template-columns: minmax(0,1fr); padding: 18px 16px; gap: 14px; }
  footer { padding: 10px 16px; }
}
</style>
