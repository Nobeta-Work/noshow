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

export interface GalleryImageListItem {
  id: number
  originalFilename: string
  displayName: string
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
