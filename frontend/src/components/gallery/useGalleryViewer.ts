import { computed, onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getPublicGalleryImage } from '@/api/media'
import { ApiError } from '@/types/api'
import type { GalleryImageListItem } from '@/types/media'
import { galleryLink, gallerySlides, imageId } from './galleryLink'

type Opening = { id: number; origin?: DOMRect; autoplay: boolean }

export function useGalleryViewer(images: Ref<GalleryImageListItem[]>) {
  const route = useRoute()
  const router = useRouter()
  const shared = shallowRef<GalleryImageListItem>()
  const slides = computed(() => gallerySlides(images.value, shared.value))
  const viewer = shallowRef<Opening>()
  const index = computed(() => slides.value.findIndex(item => item.id === viewer.value?.id))
  const pending = ref(false)
  const problem = ref('')
  const retryable = ref(false)
  let opening: Opening | undefined
  let request = 0

  function reset() {
    ++request
    opening = undefined
    viewer.value = undefined
    shared.value = undefined
    pending.value = retryable.value = false
    problem.value = ''
  }

  async function restore() {
    if (route.name !== 'gallery' || route.query.image === undefined) return reset()
    const id = imageId(route.query.image)
    const current = ++request
    const options = opening
    opening = undefined
    pending.value = retryable.value = false
    problem.value = ''
    if (!id) {
      viewer.value = undefined
      problem.value = '作品链接无效'
      return
    }

    if (!slides.value.some(item => item.id === id)) {
      viewer.value = undefined
      pending.value = true
      try {
        const item = await getPublicGalleryImage(id)
        if (request !== current) return
        if (item?.id !== id || !item.shown) {
          problem.value = '作品不存在或已停止展出'
          return
        }
        if (!images.value.some(row => row.id === id)) shared.value = item
      } catch (error) {
        if (request !== current) return
        retryable.value = !(error instanceof ApiError && error.status === 404)
        problem.value = retryable.value ? '作品暂时无法载入' : '作品不存在或已停止展出'
        return
      } finally {
        if (request === current) pending.value = false
      }
    }
    viewer.value = options?.id === id ? options : { id, autoplay: false }
  }

  function location(id?: number) {
    return { name: 'gallery', query: { ...route.query, image: id?.toString() }, hash: route.hash }
  }

  function open(position: number, origin?: DOMRect, autoplay = false) {
    const image = images.value[position]
    if (!image) return
    opening = { id: image.id, origin, autoplay }
    if (route.query.image !== undefined) {
      if (image.id === imageId(route.query.image)) void restore()
      else void router.replace(location(image.id))
    } else {
      // One history entry for the viewer, even during a long slideshow.
      void router.push({ ...location(image.id), state: { noshowGalleryViewer: true } })
    }
  }

  function change(id: number) {
    if (viewer.value && route.name === 'gallery') void router.replace(location(id))
  }

  function close() {
    reset()
    if (route.name !== 'gallery' || route.query.image === undefined) return
    if (window.history.state?.noshowGalleryViewer) router.back()
    else void router.replace(location())
  }

  function shareUrl(id: number) {
    return galleryLink(router, id, window.location.origin)
  }

  // The detail and first page load in parallel. If both contain this work,
  // keep its normal position regardless of which response arrived first.
  watch(images, (items, previous) => {
    const id = shared.value?.id
    if (id && !previous?.length && items.some(item => item.id === id)) shared.value = undefined
  })
  watch(() => route.query.image, restore, { immediate: true })
  onBeforeUnmount(() => { ++request })

  return { slides, viewer, index, pending, problem, retryable, restore, open, change, close, shareUrl }
}
