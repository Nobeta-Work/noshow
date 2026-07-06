import { request } from '@/api/http'
import type {
  GalleryImageListItem,
  GalleryImageUploadResponse,
  StoredFileListItem,
  StoredFileUploadResponse,
} from '@/types/media'

export function getAdminFiles() {
  return request<StoredFileListItem[]>('/api/admin/files')
}

export function getAdminImages() {
  return request<GalleryImageListItem[]>('/api/admin/images')
}

export function getPublicGalleryImages() {
  return request<GalleryImageListItem[]>('/api/public/gallery-images')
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
