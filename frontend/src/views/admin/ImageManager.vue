<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Maximize2, Upload } from 'lucide-vue-next'
import { getAdminImages, getGalleryTags, uploadAdminImage } from '@/api/media'
import { ApiError } from '@/types/api'
import type { GalleryImageFilters, GalleryImageListItem, GalleryImageMetadata } from '@/types/media'
import { prepareImageUpload } from '@/utils/imageUpload'
import AdminSearch from '@/components/admin/AdminSearch.vue'
import ImageEditor from '@/components/admin/ImageEditor.vue'
import { useUploadBatch } from '@/components/admin/mediaTools'
import Lightbox from '@/components/Lightbox.vue'

const images = ref<GalleryImageListItem[]>([])
const editor = ref<GalleryImageListItem>()
const viewing = ref<number>()
const uploadInput = ref<HTMLInputElement>()
const query = ref('')
const tag = ref('')
const tags = ref<string[]>([])
const sort = ref<NonNullable<GalleryImageFilters['sort']>>('newest')
const filters = [
  { label: '全部素材', shown: undefined },
  { label: '展出中', shown: true },
  { label: '已隐藏', shown: false },
]
const shown = ref<boolean>()
const nextCursor = ref<number | null>(null)
const hasMore = ref(false)
const loading = ref(false)
const error = ref('')
const tagError = ref(false)
const notice = ref('')
let revision = 0
let tagRevision = 0
let timer: number | undefined

const storageUnavailable = ref(false)
function useUploadSwitch(key: string, defaultValue: boolean) {
  const enabled = ref(defaultValue)
  try {
    const value = localStorage.getItem(key)
    if (value === 'true' || value === 'false') enabled.value = value === 'true'
  } catch {
    storageUnavailable.value = true
  }
  watch(enabled, value => {
    try {
      localStorage.setItem(key, String(value))
    } catch {
      storageUnavailable.value = true
    }
  })
  return enabled
}

const useWebp = useUploadSwitch('faramita-webp-enabled', true)
const showAfterUpload = useUploadSwitch('noshow.gallery.show-after-upload', false)

const { run, progress, failures } = useUploadBatch(async file => {
  const { uploadFile, width, height } = await prepareImageUpload(file, useWebp.value)
  return uploadAdminImage(uploadFile, width, height, showAfterUpload.value)
})

async function loadTags() {
  const id = ++tagRevision
  try {
    const result = await getGalleryTags(true)
    if (id !== tagRevision) return
    tagError.value = false
    tags.value = result
    if (tag.value && !result.includes(tag.value)) tag.value = ''
  } catch {
    if (id === tagRevision) tagError.value = true
  }
}

async function load(append = false) {
  window.clearTimeout(timer)
  const id = ++revision
  error.value = ''
  loading.value = true
  if (!append) {
    images.value = []
    hasMore.value = false
    nextCursor.value = null
  }
  try {
    const page = await getAdminImages(nextCursor.value, 32, {
      q: query.value, tag: tag.value, sort: sort.value, shown: shown.value,
    })
    if (id !== revision) return
    images.value.push(...page.items)
    nextCursor.value = page.nextCursor
    hasMore.value = page.hasMore
  } catch (e) {
    if (id === revision) error.value = e instanceof ApiError ? e.message : '图片加载失败，请重试'
  } finally {
    if (id === revision) loading.value = false
  }
}

async function loadMore() {
  if (hasMore.value && !loading.value) await load(true)
}

// Invalidate in-flight results immediately, including during the typing delay.
watch([query, tag, sort, shown], ([q], [previous]) => {
  ++revision
  window.clearTimeout(timer)
  images.value = []
  loading.value = true
  hasMore.value = false
  error.value = notice.value = ''
  timer = window.setTimeout(() => void load(), q === previous ? 0 : 220)
}, { flush: 'sync' })

function clearFilters() {
  query.value = tag.value = ''
  shown.value = undefined
}

async function upload() {
  const input = uploadInput.value
  if (!input?.files?.length || progress.value) return
  notice.value = ''
  const ids = await run(input.files)
  input.value = ''
  if (!ids.length) return
  clearFilters()
  sort.value = 'newest'
  notice.value = '已上传 ' + ids.length + ' 张图片，' + (showAfterUpload.value
    ? '已在画廊展出。' : '暂未展出。点击图片可设置展出。')
  await load()
  if (ids.length === 1) editor.value = images.value.find(item => item.id === ids[0])
}

function finishEdit(metadata?: GalleryImageMetadata) {
  const item = editor.value
  if (!item) return
  editor.value = undefined
  notice.value = metadata ? '已保存作品信息' : '作品已删除'
  if (metadata) Object.assign(item, metadata)
  if (sort.value === 'title' || query.value.trim()) {
    // The new title can move this item across pages or change the search result.
    void load()
  } else if (!metadata || (tag.value && !item.tags.includes(tag.value))
    || (shown.value !== undefined && shown.value !== item.shown)) {
    images.value = images.value.filter(i => i.id !== item.id)
    if (!images.value.length && hasMore.value) void load()
  }
  void loadTags()
}

function browseTag(value: string) {
  viewing.value = undefined
  tag.value = value
}

onMounted(() => {
  void load()
  void loadTags()
})
onBeforeUnmount(() => {
  window.clearTimeout(timer)
  ++revision
  ++tagRevision
})
</script>

<template>
  <section>
    <div class="adm-heading">
      <h1>图片素材</h1>
      <div class="adm-actions upload-settings">
        <label class="adm-toggle" title="GIF 转为动态 WebP，浏览器不支持时保留原 GIF。SVG 和 WebP 原样上传。">
          自动转 WebP
          <input v-model="useWebp" type="checkbox" role="switch" :disabled="!!progress" />
        </label>
        <label class="adm-toggle" title="仅影响从此页上传的新图片，导航图标仍默认隐藏。">
          上传后直接展出
          <input v-model="showAfterUpload" type="checkbox" role="switch" :disabled="!!progress" />
        </label>
      </div>
      <button type="button" class="adm-primary" :disabled="!!progress || loading" @click="uploadInput?.click()">
        <Upload :size="16" />上传图片
      </button>
      <input ref="uploadInput" hidden type="file" multiple accept="image/*,.gif,.svg" @change="upload" />
    </div>
    <p v-if="storageUnavailable" class="adm-muted" role="status">浏览器无法保存上传设置，当前选择仅在此页生效。</p>
    <div class="adm-tools">
      <div class="adm-filters" role="group" aria-label="画廊展示状态">
        <button
          v-for="filter in filters" :key="filter.label" type="button" :aria-pressed="shown === filter.shown"
          @click="shown = filter.shown"
        >{{ filter.label }}</button>
      </div>
      <div class="adm-actions options">
        <AdminSearch v-model="query" placeholder="搜索作品名或标签" />
        <select v-model="tag" class="adm-select" aria-label="筛选标签">
          <option value="">全部标签</option>
          <option v-for="item in tags" :key="item" :value="item">{{ item }}</option>
        </select>
        <select v-model="sort" class="adm-select" aria-label="图片排序">
          <option value="newest">最新上传</option>
          <option value="oldest">最早上传</option>
          <option value="title">作品名称</option>
        </select>
      </div>
    </div>
    <p v-if="progress || notice" class="adm-ok" role="status">{{ progress || notice }}</p>
    <p v-if="failures.length" class="adm-error" role="alert">{{ failures.join('；') }}</p>
    <p v-if="tagError" class="adm-error" role="alert">标签加载失败 <button class="adm-button" @click="loadTags">重试</button></p>
    <p v-if="error" class="adm-error" role="alert">
      {{ error }} <button class="adm-button" @click="load(hasMore)">重试</button>
    </p>

    <div v-if="images.length" class="artworks">
      <article v-for="(image, index) in images" :key="image.id">
        <button
          class="edit" type="button" :disabled="!!progress || loading"
          :aria-label="'编辑 ' + image.displayName + (image.shown ? '，展出中' : '，已隐藏')"
          @click="editor = image"
        >
          <span class="thumb"><img :src="image.downloadUrl" loading="lazy" decoding="async" alt="" /></span>
          <span class="caption">
            <span :title="image.displayName">{{ image.displayName }}</span>
            <i :class="{ shown: image.shown }" :title="image.shown ? '展出中' : '已隐藏'" />
          </span>
        </button>
        <button
          type="button" class="expand adm-icon" :aria-label="'预览 ' + image.displayName" title="预览"
          :disabled="!!progress || loading" @click="viewing = index"
        ><Maximize2 :size="16" /></button>
      </article>
    </div>
    <div v-else-if="loading" class="adm-empty" role="status">正在载入图片…</div>
    <div v-else-if="!error" class="adm-empty">
      <template v-if="tag || query || shown !== undefined">
        没有符合条件的图片
        <button type="button" class="adm-button" @click="clearFilters">清除筛选</button>
      </template>
      <template v-else>暂时没有图片，点击「上传图片」添加作品。</template>
    </div>
    <div v-if="hasMore && !error" class="adm-more">
      <button class="adm-button" type="button" :disabled="loading || !!progress" @click="loadMore">
        {{ loading ? '正在载入…' : '加载更多' }}
      </button>
    </div>

    <ImageEditor
      v-if="editor" :key="editor.id" :image="editor" :tags="tags"
      @dismiss="editor = undefined" @saved="finishEdit" @removed="finishEdit()"
    />
    <Lightbox
      v-if="viewing !== undefined" :images="images" :initial-index="viewing" :has-more="hasMore"
      :load-more="loadMore" :error-message="error" @close="viewing = undefined" @tag="browseTag"
    />
  </section>
</template>

<style scoped>
.upload-settings { margin-left: auto; gap: 20px; margin-right: 10px; }
.adm-toggle { min-height: 36px; color: var(--adm-muted); font-size: 13px; }
.adm-select { max-width: clamp(120px,13vw,215px); }
.artworks {
  display: grid; grid-template-columns: repeat(auto-fill,minmax(min(100%,clamp(182px,15.7vw,282px)),1fr)); gap: 21px 18px;
}
article { position: relative; min-width: 0; }
.edit { display: block; width: 100%; border-radius: 9px; text-align: left; }
.thumb { display: block; aspect-ratio: 1.36; overflow: hidden; background: #15213c; border-radius: 9px; }
img { width: 100%; height: 100%; object-fit: cover; transition: transform .4s; }
.edit:is(:hover,:focus-visible) img { transform: scale(1.045); }
.caption { display: flex; align-items: center; gap: 10px; padding: 10px 3px 0; color: #dce6ff; font-size: 14px; }
.caption span { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; flex: 1; }
.caption i { width: 8px; height: 8px; border-radius: 100%; border: 1px solid #8795b5; }
.caption .shown { border-color: var(--adm-blue); background: var(--adm-blue); box-shadow: 0 0 9px #93baff78; }
.expand { position: absolute; top: 7px; right: 7px; color: white; background: #050a21ac; width: 34px; min-height: 34px; }
@media (hover:hover) and (pointer:fine) {
  article:not(:hover,:focus-within) .expand { opacity: 0; }
}
@media (max-width: 900px), (min-width: 1021px) and (max-width: 1120px) {
  .adm-tools { flex-direction: column-reverse; align-items: stretch; gap: 0; }
  .options :deep(.adm-search) { flex: 1; }
  .artworks { grid-template-columns: repeat(3,minmax(0,1fr)); }
}
@media (max-width: 650px) {
  .upload-settings { order: 1; flex-basis: 100%; margin: 0; gap: 8px; justify-content: space-between; }
  .adm-toggle { gap: 6px; font-size: 12px; }
}
@media (max-width: 610px) {
  .options :deep(.adm-search) { flex: 1 0 100%; }
  .adm-select { max-width: none; flex: 1; width: 0; }
  .artworks { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px 11px; }
  .caption { font-size: 13px; padding-top: 7px; }
}
</style>
