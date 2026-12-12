import type { ApiResponse } from '@/types/api'
import { ApiError } from '@/types/api'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

let onAdminAuthFailure: (() => void) | undefined

export function setAdminAuthFailureHandler(handler: () => void) {
  onAdminAuthFailure = handler
}

export function buildUrl(path: string) {
  return `${apiBaseUrl}${path}`
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const body = init.body

  if (!['GET', 'HEAD', 'OPTIONS'].includes((init.method ?? 'GET').toUpperCase())) {
    const csrf = await request<{ headerName: string; token: string }>('/api/admin/auth/csrf')
    headers.set(csrf.headerName, csrf.token)
  }

  if (!headers.has('Content-Type') && body && !(body instanceof FormData) && !(body instanceof Blob) && !(body instanceof URLSearchParams)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(buildUrl(path), {
    credentials: 'include',
    ...init,
    headers,
  })

  const text = await response.text()
  let payload: ApiResponse<T> | null = null

  if (text) {
    try {
      payload = JSON.parse(text) as ApiResponse<T>
    } catch {
      payload = null
    }
  }

  // A reverse proxy may serve the SPA shell with HTTP 200 for a missing API.
  if (!response.ok || payload?.success !== true) {
    // The session probe and the login/logout endpoints must never re-enter recovery.
    if ((response.status === 401 || response.status === 403) &&
      path.startsWith('/api/admin/') && !path.startsWith('/api/admin/auth/')) {
      onAdminAuthFailure?.()
    }
    throw new ApiError(
      response.status,
      payload?.code ?? `HTTP_${response.status}`,
      payload?.message ?? '请求失败',
      payload?.fieldErrors,
    )
  }

  return payload.data
}
