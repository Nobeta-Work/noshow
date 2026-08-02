import { request } from '@/api/http'
import type {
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

export function getAdminImages(cursor?: number | null, limit = 32) {
  return request<CursorPage<GalleryImageListItem>>(`/api/admin/images?${pageQuery(cursor, limit)}`)
}

export function getPublicGalleryImages(cursor?: number | null, limit = 24) {
  return request<CursorPage<GalleryImageListItem>>(`/api/public/gallery-images?${pageQuery(cursor, limit)}`)
}

export async function uploadAdminFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)

  return request<StoredFileUploadResponse>('/api/admin/files', {
    method: 'POST',
    body: formData,
  })
}

export async function uploadAdminImage(file: File, width?: number | null, height?: number | null) {
  const formData = new FormData()
  formData.append('file', file)
  if (width != null) formData.append('width', String(width))
  if (height != null) formData.append('height', String(height))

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
