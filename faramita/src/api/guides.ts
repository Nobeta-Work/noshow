import { request } from '@/api/http'
import type {
  GuideAdminDetail,
  GuideAdminListItem,
  GuidePublicDetail,
  GuidePublicListItem,
  GuideUpsertRequest,
} from '@/types/guide'

export function getPublicGuides() {
  return request<GuidePublicListItem[]>('/api/public/guides')
}

export function getPublicGuideDetail(slug: string) {
  return request<GuidePublicDetail>(`/api/public/guides/${slug}`)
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
