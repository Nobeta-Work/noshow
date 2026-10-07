import { request } from '@/api/http'
import type { CurrentAdmin, LoginPayload } from '@/types/auth'

export function getAuthConfig() {
  return request<{ ssoEnabled: boolean; loginUrl: string }>('/api/admin/auth/config')
}

export function login(payload: LoginPayload) {
  return request<CurrentAdmin>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getCurrentAdmin() {
  return request<CurrentAdmin>('/api/admin/auth/me')
}

export function logout() {
  return request<null>('/api/admin/auth/logout', {
    method: 'POST',
  })
}
