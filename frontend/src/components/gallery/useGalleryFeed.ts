import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { getGalleryTags, getPublicGalleryImages } from '@/api/media'
import { ApiError } from '@/types/api'
import type { GalleryImageFilters, GalleryImageListItem } from '@/types/media'

const PAGE_SIZE = 24

export function useGalleryFeed() {
  const query = ref('')
  const tag = ref('')
  const sort = ref<NonNullable<GalleryImageFilters['sort']>>('newest')
  const term = computed(() => query.value.trim().replace(/^#/, '').trim())
  const filtered = computed(() => Boolean(term.value || tag.value))
  const tags = ref<string[]>([])
  const tagError = ref(false)
  const images = shallowRef<GalleryImageListItem[]>([])
  const loading = ref(false)
  const error = ref('')
  const hasMore = ref(false)
  const sentinel = ref<HTMLElement | null>(null)

  let revision = 0
  let debounce: number | undefined
  let cursor: number | null = null
  let pending: Promise<void> | undefined

  async function loadTags() {
    tagError.value = false
    try {
      const result = await getGalleryTags()
      if (!Array.isArray(result)) throw new Error()
      tags.value = result
    } catch {
      // A failed tag request should not hide works returned by the image endpoint.
      tagError.value = true
    }
  }

  async function fetchPage(version: number) {
    loading.value = true
    error.value = ''
    try {
      const page = await getPublicGalleryImages(cursor, PAGE_SIZE, {
        q: term.value || undefined,
        tag: tag.value || undefined,
        sort: sort.value,
      })
      if (version !== revision) return
      if (!Array.isArray(page?.items) || (page.hasMore && (page.nextCursor == null || page.nextCursor === cursor))) {
        throw new Error('Invalid gallery cursor page')
      }
      const seen = new Set(images.value.map(image => image.id))
      images.value = images.value.concat(page.items.filter(image => !seen.has(image.id)))
      hasMore.value = page.hasMore
      cursor = page.nextCursor
    } catch (cause) {
      if (version === revision) error.value = cause instanceof ApiError ? cause.message : '画廊加载失败'
    } finally {
      if (version === revision) {
        loading.value = false
        pending = undefined
      }
    }
  }

  // The wall, film strip and slideshow can reach the same cursor concurrently.
  function loadMore(): Promise<void> {
    return pending ??= fetchPage(revision)
  }

  watch([term, tag, sort], ([q], previous) => {
    // Invalidate the old query immediately, including during the typing delay.
    revision++
    window.clearTimeout(debounce)
    pending = undefined
    images.value = []
    cursor = null
    error.value = ''
    hasMore.value = false
    loading.value = true
    if (q && q !== previous?.[0]) debounce = window.setTimeout(loadMore, 240)
    else void loadMore()
  }, { immediate: true })

  watch(sentinel, (target, _, onCleanup) => {
    if (!target || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && target === sentinel.value && hasMore.value && !error.value) void loadMore()
    }, { rootMargin: '450px 0px' })
    observer.observe(target)
    onCleanup(() => observer.disconnect())
  }, { flush: 'post' })

  onMounted(loadTags)
  onUnmounted(() => {
    revision++
    window.clearTimeout(debounce)
  })

  return { query, tag, sort, filtered, tags, tagError, loadTags, images, loading, error, hasMore, sentinel, loadMore }
}
