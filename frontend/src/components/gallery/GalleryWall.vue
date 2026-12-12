<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ImageOff } from 'lucide-vue-next'
import type { GalleryImageListItem } from '@/types/media'

const props = defineProps<{
  images: GalleryImageListItem[]
  square: boolean
  captions: boolean
}>()
const emit = defineEmits<{ open: [index: number, origin?: DOMRect] }>()

const wall = ref<HTMLElement>()
const width = ref(0)
const naturalRatios = ref(new Map<number, number>())
const failed = ref(new Set<number>())
let observer: ResizeObserver | undefined

onMounted(() => {
  if (!wall.value) return
  width.value = wall.value.clientWidth
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = entry.contentRect.width
  })
  observer.observe(wall.value)
})
onUnmounted(() => observer?.disconnect())

function open(index: number, event: MouseEvent) {
  const source = (event.currentTarget as HTMLElement).querySelector('.art')
  emit('open', index, source?.getBoundingClientRect())
}

function rememberSize(image: GalleryImageListItem, event: Event) {
  if (image.width && image.height) return
  const node = event.target as HTMLImageElement
  if (node.naturalWidth) naturalRatios.value.set(image.id, node.naturalHeight / node.naturalWidth)
}

// Position tiles independently so appending a page never redistributes earlier works.
// The DOM stays in result order, including for keyboard users and the slideshow.
const layout = computed(() => {
  const compact = width.value <= 580
  if (!width.value) return { tiles: [], height: '0px', compact }
  const gap = compact ? 12 : 20
  const columns = width.value > 966 ? 4 : width.value > 616 ? 3 : 2
  const tileWidth = Math.max(1, (width.value - gap * (columns - 1)) / columns)
  const heights: number[] = Array(columns).fill(0)
  const tiles = props.images.map(image => {
    const y = Math.min(...heights)
    const column = heights.indexOf(y)
    const ratio = image.width && image.height
      ? image.height / image.width
      : naturalRatios.value.get(image.id) ?? 1
    const height = tileWidth * (props.square ? 1 : ratio)
    heights[column] = y + height + (props.captions ? compact ? 45 : 60 : gap)
    return {
      image,
      height: height + 'px',
      style: {
        width: tileWidth + 'px',
        transform: 'translate(' + column * (tileWidth + gap) + 'px,' + y + 'px)',
      },
    }
  })
  return { tiles, height: Math.max(...heights) + 'px', compact }
})
</script>

<template>
  <div ref="wall" class="gallery-wall" :class="{ compact: layout.compact }" :style="{ height: layout.height }">
    <button
      v-for="({ image, height, style }, index) in layout.tiles"
      :key="image.id"
      type="button"
      class="tile"
      :style="style"
      :aria-label="'查看作品 ' + image.displayName"
      @click="open(index, $event)"
    >
      <span class="art" :style="{ height }">
        <span v-if="failed.has(image.id)" class="placeholder"><ImageOff :size="22" />图片加载失败</span>
        <img
          v-else
          :src="image.downloadUrl"
          alt=""
          :width="image.width ?? undefined"
          :height="image.height ?? undefined"
          :loading="index < 8 ? 'eager' : 'lazy'"
          decoding="async"
          @load="rememberSize(image, $event)"
          @error="failed.add(image.id)"
        />
      </span>
      <span v-if="captions" class="caption">
        <strong :title="image.displayName">{{ image.displayName }}</strong>
        <small v-if="image.tags?.length">#{{ image.tags[0] }}</small>
      </span>
    </button>
  </div>
</template>

<style scoped>
.gallery-wall { position: relative; width: 100%; }
.tile {
  position: absolute; top: 0; left: 0; text-align: left; color: #f5f7ff;
  transition: transform .43s cubic-bezier(.18,.72,.18,1), width .4s ease;
  animation: appear .44s both; cursor: pointer; scroll-margin-top: calc(var(--header) + 16px);
}
@keyframes appear { from { opacity: 0; translate: 0 12px; } to { opacity: 1; translate: 0; } }
.art {
  display: block; position: relative; overflow: hidden;
  border-radius: 4px; background: #101834; transition: height .4s ease;
}
.art::after {
  content: ''; position: absolute; inset: 7px; border: 1px solid #ffe7b76b;
  opacity: 0; transition: opacity .4s; pointer-events: none;
}
.art img {
  width: 100%; height: 100%; object-fit: cover;
  transition: transform .65s cubic-bezier(.18,.7,.25,1), filter .38s;
}
.placeholder { display: flex; height: 100%; justify-content: center; align-items: center; gap: 8px; color: var(--sub); font-size: 13px; }
.caption { display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 44px; }
.caption strong, .caption small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.caption strong { font-size: 16px; font-weight: 500; letter-spacing: .04em; transition: color .26s; }
.caption small { color: #97a8cc; font-size: 13px; max-width: 40%; }
.tile:is(:hover, :focus-visible) img { transform: scale(1.035); filter: brightness(1.06); }
.tile:is(:hover, :focus-visible) .art::after { opacity: 1; }
.tile:is(:hover, :focus-visible) strong { color: var(--gold); }
.compact .caption { height: 36px; gap: 6px; }
.compact strong { font-size: 14px; }
.compact small { font-size: 11px; }
@media (prefers-reduced-motion: reduce) {
  .tile, .art, .art::after, .art img { animation: none; transition: none; }
}
</style>
