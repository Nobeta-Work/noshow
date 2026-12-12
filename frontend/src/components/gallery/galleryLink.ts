import type { Router } from 'vue-router'
import type { GalleryImageListItem } from '@/types/media'

export function imageId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}

// Never include the sender's filters, tracking query, or raw /i/ path.
export function galleryLink(router: Pick<Router, 'resolve'>, id: number, origin: string) {
  const { href } = router.resolve({ name: 'gallery', query: { image: String(id) } })
  return new URL(href, origin).href
}

// Keep a shared image at the front of this film strip until the viewer closes.
// It may later turn up in a cursor page. The wall itself stays in server order.
export function gallerySlides(items: GalleryImageListItem[], shared?: GalleryImageListItem) {
  return shared ? [shared, ...items.filter(item => item.id !== shared.id)] : items
}
