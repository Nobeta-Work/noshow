<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Copy, Download, FileText, Trash2, Upload } from 'lucide-vue-next'
import { deleteAdminFile, getAdminFiles, uploadAdminFile } from '@/api/media'
import { copyUrl, formatSize, useUploadBatch } from '@/components/admin/mediaTools'
import { ApiError } from '@/types/api'
import type { StoredFileListItem } from '@/types/media'

const files = ref<StoredFileListItem[]>([])
const uploadInput = ref<HTMLInputElement>()
const loading = ref(false)
const deleting = ref(false)
const dragging = ref(false)
const error = ref('')
const notice = ref('')
const nextCursor = ref<number | null>(null)
const hasMore = ref(false)
const date = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' })
const { run, progress, failures } = useUploadBatch(uploadAdminFile)
const busy = computed(() => !!progress.value || loading.value || deleting.value)

async function load(append = false) {
  if (busy.value) return
  loading.value = true
  error.value = ''
  if (!append) {
    files.value = []
    nextCursor.value = null
    hasMore.value = false
  }
  try {
    const page = await getAdminFiles(nextCursor.value)
    files.value.push(...page.items)
    nextCursor.value = page.nextCursor
    hasMore.value = page.hasMore
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : '文件列表加载失败'
  } finally {
    loading.value = false
  }
}

async function upload(items?: FileList | null) {
  dragging.value = false
  if (busy.value || !items?.length) return
  error.value = notice.value = ''
  const ids = await run(items)
  if (uploadInput.value) uploadInput.value.value = ''
  if (ids.length) {
    notice.value = '已上传 ' + ids.length + ' 个文件'
    await load()
  }
}

async function copy(file: StoredFileListItem) {
  notice.value = await copyUrl(file.downloadUrl)
}

async function remove(file: StoredFileListItem) {
  if (busy.value || !window.confirm('确定删除「' + file.originalFilename + '」？已分享的链接也会失效。')) return
  deleting.value = true
  error.value = notice.value = ''
  try {
    await deleteAdminFile(file.id)
    files.value = files.value.filter(item => item.id !== file.id)
    notice.value = '文件已删除'
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : '文件删除失败，请稍后重试'
  } finally {
    deleting.value = false
  }
  if (!files.value.length && hasMore.value) await load()
}

onMounted(() => void load())
</script>

<template>
  <section>
    <div class="adm-heading">
      <h1>文件管理</h1>
      <button type="button" class="adm-primary" :disabled="busy" @click="uploadInput?.click()">
        <Upload :size="16" />上传文件
      </button>
    </div>
    <input ref="uploadInput" hidden multiple type="file" @change="upload(uploadInput?.files)" />
    <button
      type="button" class="drop" :class="{ dragging }" :disabled="busy"
      @click="uploadInput?.click()" @dragover.prevent="dragging = !busy"
      @dragleave="dragging = false" @drop.prevent="upload($event.dataTransfer?.files)"
    >
      <Upload :size="20" /><span>拖放文件到这里，或点击选择多个文件</span>
    </button>
    <p v-if="progress || notice" class="adm-ok" role="status">{{ progress || notice }}</p>
    <p v-if="failures.length" class="adm-error" role="alert">{{ failures.join('；') }}</p>
    <p v-if="error" class="adm-error" role="alert">
      {{ error }} <button v-if="!files.length" class="adm-button" @click="load()">重试</button>
    </p>
    <div v-if="files.length">
      <div class="file-row labels" aria-hidden="true">
        <span>文件名</span><span>大小</span><span>上传日期</span><span>操作</span>
      </div>
      <article v-for="file in files" :key="file.id" class="file-row">
        <div class="identity">
          <span class="file-icon">
            <span v-if="file.extension && file.extension.length <= 5">{{ file.extension }}</span>
            <FileText v-else :size="18" />
          </span>
          <div>
            <h2 :title="file.originalFilename">{{ file.originalFilename }}</h2>
            <p class="adm-muted" :title="file.contentType">{{ file.contentType }}</p>
          </div>
        </div>
        <span>{{ formatSize(file.fileSize) }}</span>
        <time :datetime="file.uploadedAt">{{ date.format(new Date(file.uploadedAt)) }}</time>
        <div class="commands">
          <a
            class="adm-icon" :href="file.downloadUrl" :download="file.originalFilename"
            title="下载" :aria-label="'下载 ' + file.originalFilename"
            target="_blank" rel="noopener noreferrer"
          ><Download :size="17" /></a>
          <button
            type="button" class="adm-icon" title="复制链接" :aria-label="'复制链接 ' + file.originalFilename"
            @click="copy(file)"
          ><Copy :size="16" /></button>
          <button
            type="button" class="adm-icon danger" title="删除" :aria-label="'删除 ' + file.originalFilename"
            :disabled="busy" @click="remove(file)"
          ><Trash2 :size="16" /></button>
        </div>
      </article>
    </div>
    <div v-else-if="!error" class="adm-empty" role="status">{{ loading ? '正在载入文件…' : '暂时没有文件' }}</div>
    <div v-if="hasMore" class="adm-more">
      <button class="adm-button" type="button" :disabled="busy" @click="load(true)">
        {{ loading ? '正在载入…' : '加载更多' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.drop {
  display: flex; justify-content: center; align-items: center; gap: 10px; width: 100%; padding: 28px 10px;
  color: var(--adm-muted); border: 1px dashed #95b9ff61; background: #12244969;
  border-radius: 9px; font-size: 14px; margin-bottom: 14px;
}
.drop > * { pointer-events: none; }
.drop:enabled:is(:hover,.dragging) { color: #edf4ff; border-color: var(--adm-blue); background: #182d59; }
.file-row {
  display: grid; grid-template-columns: minmax(0,1fr) 95px 120px 120px; gap: 18px;
  align-items: center; padding: 16px 0; color: var(--adm-muted); font-size: 13px; border-bottom: 1px solid var(--line);
}
.labels { font-size: 12px; padding-bottom: 10px; }
.labels span:last-child { text-align: right; padding-right: 12px; }
.identity, .commands, .file-icon { display: flex; align-items: center; }
.identity { gap: 14px; min-width: 0; }
.identity div { min-width: 0; }
.identity :is(h2,p) { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
h2 { font-size: 15px; margin-bottom: 3px; color: #edf3ff; }
.file-icon {
  color: var(--adm-blue); flex: none; width: 44px; height: 44px; border-radius: 8px; background: #1b2c4c;
  justify-content: center; font-size: 10px; text-transform: uppercase; font-weight: 600;
}
.commands { justify-content: flex-end; }
@media (max-width: 760px) {
  .file-row { grid-template-columns: auto 1fr auto; gap: 9px 12px; font-size: 12px; padding-block: 15px 6px; }
  .labels { display: none; }
  .identity { grid-column: 1 / -1; gap: 10px; }
  .commands .adm-icon { width: 36px; }
}
@media (max-width: 480px) {
  .drop { display: none; }
  .file-row { gap: 6px; }
}
</style>
