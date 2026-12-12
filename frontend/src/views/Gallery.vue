<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import {
  ChevronDown, Columns3, Eye, EyeOff, Image as ImageIcon,
  LayoutGrid, LoaderCircle, Play, Search, X,
} from 'lucide-vue-next'
import GalleryWall from '@/components/gallery/GalleryWall.vue'
import { reveal, scrollTrack } from '@/components/gallery/track'
import { useGalleryFeed } from '@/components/gallery/useGalleryFeed'
import { useGalleryViewer } from '@/components/gallery/useGalleryViewer'
import Lightbox from '@/components/Lightbox.vue'

const {
  query, tag, sort, filtered, tags, tagError, loadTags, images, loading,
  error, hasMore, sentinel, loadMore,
} = useGalleryFeed()
const search = ref<HTMLInputElement>()
const tagBar = ref<HTMLElement>()
const square = ref(false)
const captions = ref(true)
const {
  slides, viewer, index, pending, problem, retryable, restore, open, change, close, shareUrl,
} = useGalleryViewer(images)
const captionLabel = computed(() => captions.value ? '隐藏图注' : '显示图注')
const availableTags = computed(() =>
  tag.value && !tags.value.includes(tag.value) ? [...tags.value, tag.value] : tags.value,
)

function resetSearch() {
  query.value = ''
  search.value?.focus()
}

async function selectTag(value: string, fromViewer = false) {
  tag.value = value
  if (fromViewer) {
    close()
    query.value = ''
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  await nextTick()
  const chip = reveal(tagBar.value, '[aria-pressed=true]')
  if (fromViewer) chip?.focus({ preventScroll: true })
}

function handleKey(event: KeyboardEvent) {
  if (viewer.value || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key === '/' && document.activeElement !== search.value) {
    event.preventDefault()
    search.value?.focus()
  } else if (event.key === 'Escape' && document.activeElement === search.value) {
    query.value = ''
    search.value?.blur()
  }
}

onMounted(() => window.addEventListener('keydown', handleKey))
onUnmounted(() => window.removeEventListener('keydown', handleKey))
</script>

<template>
  <Teleport defer to="#portal-tools">
    <div class="gallery-tools">
      <button
        type="button"
        :aria-pressed="!captions"
        :title="captionLabel"
        :aria-label="captionLabel"
        @click="captions = !captions"
      >
        <Eye v-if="captions" :size="19" />
        <EyeOff v-else :size="19" />
        <span class="caption-label">{{ captionLabel }}</span>
      </button>
      <button
        type="button"
        :disabled="!images.length"
        aria-label="开始展映"
        title="开始展映"
        @click="open(0, undefined, true)"
      >
        <Play :size="19" /><span>展映</span>
      </button>
    </div>
  </Teleport>

  <section class="gallery" aria-label="彼岸画廊">
    <div class="heading">
      <div class="title">
        <h1>彼岸画廊</h1><i aria-hidden="true"></i>
        <span aria-live="polite" v-if="images.length || (!loading && !error)">
          {{ images.length }}{{ hasMore ? '+' : '' }} 幅
        </span>
      </div>
      <div class="search">
        <Search :size="19" />
        <input ref="search" v-model="query" type="search" autocomplete="off" placeholder="搜索作品或标签" aria-label="搜索作品或标签" />
        <button v-if="query" type="button" aria-label="清空搜索" @click="resetSearch"><X :size="18" /></button>
        <kbd v-else aria-hidden="true">/</kbd>
      </div>
    </div>

    <div class="toolbar">
      <div ref="tagBar" class="tags" role="group" aria-label="按标签浏览" @wheel="scrollTrack">
        <button type="button" :aria-pressed="!tag" @click="selectTag('')">全部</button>
        <button v-for="item in availableTags" :key="item" type="button" :aria-pressed="tag === item" @click="selectTag(item)">
          {{ item }}
        </button>
        <button v-if="tagError" type="button" @click="loadTags">重新加载标签</button>
      </div>
      <div class="options">
        <label class="sort">
          <select v-model="sort" aria-label="作品排序">
            <option value="newest">最新加入</option>
            <option value="oldest">最早加入</option>
            <option value="title">作品名称</option>
          </select>
          <ChevronDown :size="15" />
        </label>
        <button type="button" :aria-pressed="!square" title="原比例瀑布流" aria-label="原比例瀑布流" @click="square = false">
          <Columns3 :size="19" />
        </button>
        <button type="button" :aria-pressed="square" title="方格排列" aria-label="方格排列" @click="square = true">
          <LayoutGrid :size="19" />
        </button>
      </div>
    </div>

    <div v-if="pending || problem" class="status share-status" :role="problem ? 'alert' : 'status'">
      <LoaderCircle v-if="pending" class="animate-spin" :size="17" />
      <span>{{ problem || '正在打开分享的作品…' }}</span>
      <button v-if="retryable" type="button" @click="restore">重试</button>
      <button type="button" @click="close">{{ pending ? '取消' : '返回画廊' }}</button>
    </div>

    <GalleryWall
      v-if="images.length"
      :images="images"
      :captions="captions"
      :square="square"
      @open="open"
    />
    <div v-else-if="loading" class="skeleton" role="status" aria-label="正在加载作品">
      <span v-for="height in [66, 148, 100, 76, 115, 89, 71, 125]" :key="height" :style="{ aspectRatio: '100 / ' + height }"></span>
    </div>
    <div v-else-if="!error" class="empty">
      <ImageIcon :size="32" />
      <p>{{ filtered ? '暂时没有符合条件的作品' : '还没有作品展出' }}</p>
      <button v-if="filtered" type="button" @click="query = ''; selectTag('')">清空筛选</button>
    </div>

    <div v-if="error" class="status" role="alert">
      <span>{{ error }}</span><button type="button" @click="loadMore()">重试</button>
    </div>
    <div v-else-if="loading && images.length" class="status" role="status">
      <LoaderCircle class="animate-spin" :size="18" />正在载入更多作品
    </div>
    <div v-else-if="hasMore && !viewer" ref="sentinel" class="status">
      <button type="button" @click="loadMore()">加载更多</button>
    </div>

    <Lightbox
      v-if="viewer && index >= 0"
      :images="slides"
      :initial-index="index"
      :share-url="shareUrl"
      :origin="viewer.origin"
      :autoplay="viewer.autoplay"
      :has-more="hasMore"
      :load-more="loadMore"
      :error-message="error"
      @change="change"
      @close="close"
      @tag="value => selectTag(value, true)"
    />
  </section>
</template>

<style scoped>
.gallery {
  min-height: calc(100svh - var(--header));
  padding: 40px var(--inset) max(86px, env(safe-area-inset-bottom));
  background: radial-gradient(ellipse 70% 380px at 30% -150px, #172848aa, transparent);
}
.gallery :is(button, select), .gallery-tools button { cursor: pointer; }
.gallery-tools, .gallery-tools button, .heading, .toolbar, .title, .options, .search, .tags, .sort, .status {
  display: flex; align-items: center;
}
.gallery-tools { gap: 12px; color: #ced9f3; }
.gallery-tools button, .options button {
  display: inline-flex; justify-content: center; align-items: center; min-width: 34px; min-height: 40px;
  gap: 9px; font-size: 14px; letter-spacing: .045em; transition: color .24s;
}
.gallery-tools button:disabled { opacity: .4; cursor: default; }
.gallery-tools button:enabled:hover, .options button[aria-pressed=true], .tags button[aria-pressed=true] { color: var(--gold); }
.gallery-tools :deep(svg), .options :deep(svg), .search :deep(svg) { flex: none; stroke-width: 1.65; }
.heading, .toolbar { justify-content: space-between; }
.title { height: 58px; align-items: baseline; white-space: nowrap; }
.title h1 { font: 700 46px/58px var(--song); color: var(--ivory); letter-spacing: .024em; }
.title i {
  align-self: flex-start; margin: 8px 21px 0 5px; width: 12px; height: 12px; background: var(--gold);
  clip-path: polygon(50% 0,63% 37%,100% 50%,63% 63%,50% 100%,37% 63%,0 50%,37% 37%);
  animation: glow 4s ease-in-out infinite;
}
@keyframes glow { 50% { transform: scale(1.25); opacity: .65; } }
.title span { font-size: 14px; color: var(--sub); letter-spacing: .06em; }
.search { gap: 12px; width: min(32vw, 300px); height: 44px; color: #a4b3d4; border-bottom: 1px solid #455070; margin-top: 12px; }
.search:focus-within { border-color: var(--gold); color: #fff; }
.search input { min-width: 0; width: 100%; height: 42px; color: white; background: none; border: 0; outline: none; appearance: none; }
.search input::-webkit-search-cancel-button { display: none; }
.search input::placeholder { color: #8c9cbd; }
.search kbd { flex: none; font-size: 13px; line-height: 20px; color: #9fadd1; border: 1px solid #394564; text-align: center; border-radius: 4px; width: 23px; }
.search button { display: grid; place-items: center; min-width: 29px; min-height: 40px; }
.toolbar { margin: 22px 0 21px; min-height: 42px; gap: 28px; }
.tags { position: relative; gap: 26px; overflow-x: auto; scrollbar-width: none; white-space: nowrap; min-width: 0; }
.tags::-webkit-scrollbar { display: none; }
.tags button { flex: none; position: relative; color: #a8b5d3; font-size: 15px; letter-spacing: .06em; line-height: 42px; transition: color .28s; }
.tags button:focus-visible { outline-offset: -2px; }
.tags button:hover, .options button:hover { color: white; }
.tags button[aria-pressed=true]::after {
  content: ''; position: absolute; bottom: 1px; inset-inline: 0; height: 2px; background: var(--gold); animation: unfold .34s ease-out;
}
@keyframes unfold { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.options { flex: none; gap: 9px; color: #7f91b6; }
.sort { position: relative; color: #d2ddf8; margin-right: 9px; }
.sort::after { content: ''; height: 20px; border-right: 1px solid #34405d; margin-left: 16px; }
.sort select { appearance: none; color: inherit; padding-right: 24px; font-size: 14px; min-height: 42px; }
.sort svg { position: absolute; right: 16px; pointer-events: none; }
.sort option { background: #101830; }
.empty { display: grid; justify-items: center; padding: 16vh 0; color: var(--sub); }
.empty p { margin: 12px auto 18px; }
.status { justify-content: center; gap: 12px; min-height: 84px; font-size: 14px; color: var(--sub); }
.share-status { flex-wrap: wrap; min-height: 54px; margin: 0 0 18px; color: var(--ivory); background: #25395851; border-radius: 5px; padding: 4px 12px; }
.empty button, .status button { padding: 8px 0; color: #ffe1a9; border-bottom: 1px solid #e5bc7966; }
.skeleton { columns: 4; column-gap: 20px; }
.skeleton span { display: block; break-inside: avoid; margin-bottom: 20px; border-radius: 4px; background: #101932; animation: loading 2s ease-in-out infinite; }
@keyframes loading { 50% { opacity: .45; } }
@media (max-width: 1050px) { .skeleton { columns: 3; } }
@media (max-width: 900px) {
  .gallery { padding-top: 26px; }
  .title h1 { font-size: 38px; }
  .search { width: 34vw; }
  .toolbar { gap: 16px; margin: 18px 0; }
  .tags { gap: 20px; }
  .options { gap: 4px; }
}
@media (max-width: 670px) { .skeleton { columns: 2; column-gap: 12px; } }
@media (min-width: 761px) { .gallery-tools .caption-label { display: none; } }
@media (max-width: 620px) {
  .gallery { padding-top: 19px; }
  .heading { display: block; }
  .title { height: 44px; }
  .title h1 { font-size: 32px; line-height: 44px; }
  .title i { margin: 6px 14px 0 4px; width: 9px; height: 9px; }
  .title span { font-size: 13px; }
  .search { margin: 7px 0 0; width: 100%; height: 42px; }
  .search kbd { display: none; }
  .search input { font-size: 16px; }
  .toolbar { gap: 6px 14px; flex-wrap: wrap; margin: 10px 0 11px; }
  .tags { gap: 19px; width: 100%; }
  .tags button { font-size: 14px; line-height: 40px; }
  .options { width: 100%; gap: 10px; }
  .sort { margin-right: auto; }
  .sort::after { display: none; }
  .sort svg { right: 0; }
  .sort select { min-height: 36px; }
}
@media (prefers-reduced-motion: reduce) {
  .gallery *, .tags button::after { animation: none; transition: none; }
}
</style>
