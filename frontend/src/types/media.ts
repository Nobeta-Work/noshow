export interface StoredFileListItem {
  id: number
  originalFilename: string
  extension: string | null
  contentType: string
  fileSize: number
  downloadUrl: string
  uploadedBy: number
  uploadedAt: string
}

export interface GalleryImageFilters {
  q?: string
  tag?: string
  sort?: 'newest' | 'oldest' | 'title'
  shown?: boolean
}

export interface GalleryImageMetadata {
  displayName: string
  tags: string[]
  shown: boolean
}

export interface GalleryImageListItem extends GalleryImageMetadata {
  id: number
  originalFilename: string
  contentType: string
  fileSize: number
  width: number | null
  height: number | null
  downloadUrl: string
  uploadedBy: number
  uploadedAt: string
}

export interface StoredFileUploadResponse {
  id: number
  downloadUrl: string
}

export interface GalleryImageUploadResponse {
  id: number
  downloadUrl: string
}

export interface GalleryUploadResult {
  file: File
  width: number | null
  height: number | null
}

export interface CursorPage<T> {
  items: T[]
  nextCursor: number | null
  hasMore: boolean
}
