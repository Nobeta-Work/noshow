import type { Router } from 'vue-router'
import type { getAuthConfig } from '@/api/auth'
import type { CurrentAdmin } from '@/types/auth'

const returnKey = 'noshow:admin:return'

export function adminDestination(router: Pick<Router, 'resolve'>, requested: unknown): string {
  // Only a Vue Router destination. Never pass this path to Para or use it as redirect_uri.
  if (typeof requested === 'string' && requested.startsWith('/admin/') && !requested.includes('\\')) {
    const target = router.resolve(requested)
    if (target.meta.requiresAuth === true) return target.fullPath
  }
  return '/admin/guides'
}

export function saveDestination(path: string) {
  try {
    sessionStorage.setItem(returnKey, path)
  } catch {
    // Without sessionStorage the callback still works, using the default admin route.
  }
}

export function takeDestination() {
  try {
    const saved = sessionStorage.getItem(returnKey)
    sessionStorage.removeItem(returnKey)
    return saved
  } catch {
    return null
  }
}

export const denied = '此账号没有 NoShow 管理权限，请联系管理员绑定账号。'
export const unavailable = '暂时无法确认登录状态，请稍后重试。'

type LoginStep =
  | { type: 'error'; message: string }
  | { type: 'resume' | 'local' }
  | { type: 'sso'; url: string }

export async function resolveAdminLogin(
  query: { error?: unknown; sso?: unknown },
  getSession: () => Promise<CurrentAdmin | null>,
  getConfig: typeof getAuthConfig,
): Promise<LoginStep> {
  if (query.error === 'access_denied') return { type: 'error', message: denied }
  if (query.error === 'session_unavailable') return { type: 'error', message: unavailable }
  if (query.error) return { type: 'error', message: 'Para Auth 登录失败，请重试。' }
  if (await getSession()) return { type: 'resume' }

  // A successful callback without a usable session must not launch OAuth again.
  if (query.sso === 'complete') {
    return { type: 'error', message: '登录后未能恢复管理会话，请检查站点 Cookie 设置后重试。' }
  }

  const config = await getConfig()
  if (config?.ssoEnabled === false) return { type: 'local' }
  if (config?.ssoEnabled === true && config.loginUrl === '/oauth2/authorization/para') {
    return { type: 'sso', url: config.loginUrl }
  }
  return { type: 'error', message: '无法读取登录配置，请稍后重试。' }
}
