import { request } from '@/api/http'
import type {
  GalleryImageFilters,
  GalleryImageMetadata,
  GalleryImageListItem,
  GalleryImageUploadResponse,
  CursorPage,
  StoredFileListItem,
  StoredFileUploadResponse,
} from '@/types/media'

function pageQuery(cursor?: number | null, limit = 24) {
  const params = new URLSearchParams({ limit: String(limit) })
  if (cursor != null) params.set('cursor', String(cursor))
  return params.toString()
}

export function getAdminFiles(cursor?: number | null, limit = 32) {
  return request<CursorPage<StoredFileListItem>>(`/api/admin/files?${pageQuery(cursor, limit)}`)
}

function galleryQuery(cursor: number | null | undefined, limit: number, filters: GalleryImageFilters) {
  const params = new URLSearchParams(pageQuery(cursor, limit))
  if (filters.q?.trim()) params.set('q', filters.q.trim())
  if (filters.tag?.trim()) params.set('tag', filters.tag.trim())
  if (filters.sort) params.set('sort', filters.sort)
  if (filters.shown !== undefined) params.set('shown', String(filters.shown))
  return params.toString()
}

export function getAdminImages(cursor?: number | null, limit = 32, filters: GalleryImageFilters = {}) {
  return request<CursorPage<GalleryImageListItem>>(`/api/admin/images?${galleryQuery(cursor, limit, filters)}`)
}

export function getPublicGalleryImages(cursor?: number | null, limit = 24, filters: GalleryImageFilters = {}) {
  const query = galleryQuery(cursor, limit, filters)
  return request<CursorPage<GalleryImageListItem>>(`/api/public/gallery-images?${query}`)
}

export function getPublicGalleryImage(id: number) {
  return request<GalleryImageListItem>(`/api/public/gallery-images/${id}`)
}

export function getGalleryTags(admin = false) {
  return request<string[]>(admin ? '/api/admin/images/tags' : '/api/public/gallery-images/tags')
}

export function updateImageMetadata(id: number, data: GalleryImageMetadata) {
  return request<void>(`/api/admin/images/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function uploadAdminFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)

  return request<StoredFileUploadResponse>('/api/admin/files', {
    method: 'POST',
    body: formData,
  })
}

export async function uploadAdminImage(file: File, width?: number | null, height?: number | null, shown = false) {
  const formData = new FormData()
  formData.append('file', file)
  if (width != null) formData.append('width', String(width))
  if (height != null) formData.append('height', String(height))
  formData.append('shown', String(shown))

  return request<GalleryImageUploadResponse>('/api/admin/images', {
    method: 'POST',
    body: formData,
  })
}

export function deleteAdminImage(id: number) {
  return request<void>(`/api/admin/images/${id}`, { method: 'DELETE' })
}

export function updateImageDisplayName(id: number, displayName: string) {
  return request<void>(`/api/admin/images/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ displayName }),
  })
}

export function deleteAdminFile(id: number) {
  return request<void>(`/api/admin/files/${id}`, { method: 'DELETE' })
}
