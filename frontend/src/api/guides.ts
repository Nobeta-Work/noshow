import { request } from '@/api/http'
import type {
  GuideAdminDetail,
  GuideAdminListItem,
  GuidePublicDetail,
  GuidePublicListItem,
  GuideUpsertRequest,
} from '@/types/guide'

// A stalled connection must not keep the static orbit waiting indefinitely.
function publicGuideRequest<T>(path: string) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 6000)
  return request<T>(path, { signal: controller.signal }).finally(() => window.clearTimeout(timeout))
}

export async function getPublicGuides() {
  const guides = await publicGuideRequest<GuidePublicListItem[]>('/api/public/guides')
  if (!Array.isArray(guides)) {
    throw new Error('Guide 列表接口返回了无效数据')
  }
  return guides
}

export async function getPublicGuideDetail(slug: string) {
  const guide = await publicGuideRequest<GuidePublicDetail>(`/api/public/guides/${slug}`)
  if (!guide || typeof guide !== 'object' || typeof guide.slug !== 'string') {
    throw new Error('Guide 详情接口返回了无效数据')
  }
  return guide
}

export function getAdminGuides() {
  return request<GuideAdminListItem[]>('/api/admin/guides')
}

export function getAdminGuideDetail(id: number) {
  return request<GuideAdminDetail>(`/api/admin/guides/${id}`)
}

export function createAdminGuide(payload: GuideUpsertRequest) {
  return request<GuideAdminDetail>('/api/admin/guides', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminGuide(id: number, payload: GuideUpsertRequest) {
  return request<GuideAdminDetail>(`/api/admin/guides/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}
