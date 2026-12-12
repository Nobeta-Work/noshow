import { request } from '@/api/http'
import type { CurrentAdmin, LoginPayload } from '@/types/auth'

function requireAdmin(admin: CurrentAdmin | null | undefined): CurrentAdmin {
  if (!admin || !Number.isInteger(admin.id) || typeof admin.username !== 'string' ||
      typeof admin.displayName !== 'string') {
    throw new Error('管理员接口返回了无效数据')
  }
  return admin
}

export function getAuthConfig() {
  return request<{ ssoEnabled: boolean; loginUrl: string }>('/api/admin/auth/config')
}

export function login(payload: LoginPayload) {
  return request<CurrentAdmin>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  }).then(requireAdmin)
}

export function getCurrentAdmin() {
  return request<CurrentAdmin>('/api/admin/auth/me').then(requireAdmin)
}

export function logout() {
  return request<null>('/api/admin/auth/logout', {
    method: 'POST',
  })
}
