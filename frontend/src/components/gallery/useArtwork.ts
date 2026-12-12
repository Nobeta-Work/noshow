import { computed, onMounted, onUnmounted, ref, watch, type ComputedRef } from 'vue'
import type { GalleryImageListItem } from '@/types/media'

const ZOOM_FACTOR = 2.15

export function useArtwork(
  image: ComputedRef<GalleryImageListItem | undefined>,
  pause: () => void,
  step: (direction: number) => void,
) {
  const art = ref<HTMLButtonElement>()
  const zoomed = ref(false)
  const failed = ref(false)
  const naturalSize = ref({ width: 0, height: 0 })
  const viewport = ref({ width: 0, height: 0, inset: 0 })
  const offset = ref({ x: 0, y: 0 })
  let resizeObserver: ResizeObserver | undefined
  let drag: { id: number; x: number; y: number; startX: number; startY: number } | undefined
  let suppressClick = false

  const dimensions = computed(() => {
    const item = image.value
    return item?.width && item.height ? { width: item.width, height: item.height } : naturalSize.value
  })

  const fitted = computed(() => {
    const { width, height } = dimensions.value
    const box = viewport.value
    if (!width || !height || !box.width || !box.height) return undefined
    const scale = Math.min((box.width - box.inset) / width, box.height / height)
    const ratio = scale * (zoomed.value ? ZOOM_FACTOR : 1)
    return { width: width * ratio, height: height * ratio }
  })

  const imageStyle = computed(() => fitted.value && ({
    width: fitted.value.width + 'px',
    height: fitted.value.height + 'px',
    transform: 'translate(' + offset.value.x + 'px,' + offset.value.y + 'px)',
  }))

  function pan(x: number, y: number) {
    const maxX = Math.max(0, ((fitted.value?.width ?? 0) - viewport.value.width) / 2)
    const maxY = Math.max(0, ((fitted.value?.height ?? 0) - viewport.value.height) / 2)
    offset.value = {
      x: Math.max(-maxX, Math.min(x, maxX)),
      y: Math.max(-maxY, Math.min(y, maxY)),
    }
  }

  function measure() {
    const frame = art.value
    if (!frame) return
    const inset = parseFloat(getComputedStyle(frame).paddingLeft) * 2
    viewport.value = { width: frame.clientWidth, height: frame.clientHeight, inset }
    pan(offset.value.x, offset.value.y)
  }

  function onLoad(event: Event) {
    const img = event.target as HTMLImageElement
    naturalSize.value = { width: img.naturalWidth, height: img.naturalHeight }
  }

  function setZoom(on: boolean, event?: MouseEvent) {
    if (on && (!art.value || failed.value)) return
    if (on) pause()
    zoomed.value = on
    if (on && event?.detail && art.value) {
      // Keep the selected detail under the pointer as the image expands.
      const rect = art.value.getBoundingClientRect()
      pan(
        (rect.left + rect.width / 2 - event.clientX) * (ZOOM_FACTOR - 1),
        (rect.top + rect.height / 2 - event.clientY) * (ZOOM_FACTOR - 1),
      )
    } else {
      pan(0, 0)
    }
  }

  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    suppressClick = false
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      startX: offset.value.x, startY: offset.value.y,
    }
    art.value?.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (Math.hypot(dx, dy) > 9) suppressClick = true
    if (zoomed.value) pan(drag.startX + dx, drag.startY + dy)
  }

  function end(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    drag = undefined
    if (!zoomed.value && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      suppressClick = true
      step(dx < 0 ? 1 : -1)
    }
  }

  function cancel() {
    drag = undefined
    suppressClick = true
  }

  function click(event: MouseEvent) {
    if (!suppressClick || !event.detail) {
      if (failed.value) failed.value = false
      else setZoom(!zoomed.value, event)
    }
    suppressClick = false
  }

  watch(() => image.value?.id, () => {
    setZoom(false)
    failed.value = false
    naturalSize.value = { width: 0, height: 0 }
    drag = undefined
  })

  onMounted(() => {
    if (!art.value) return
    resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(art.value)
  })
  onUnmounted(() => resizeObserver?.disconnect())

  return {
    art, zoomed, failed, dimensions, imageStyle, measure, onLoad, setZoom,
    gestures: { pointerdown: start, pointermove: move, pointerup: end, pointercancel: cancel, click },
  }
}
