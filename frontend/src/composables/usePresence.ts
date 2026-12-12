import { onMounted, onUnmounted, readonly, ref } from 'vue'
import { request } from '@/api/http'
import { GUIDE_DATA_SOURCE } from '@/config/guideProjects'

const visitors = ref(1)
export const online = readonly(visitors)

// A random value scoped to this tab. Never sent as a cookie or put in a URL.
let tabId: string | undefined
function visitId() {
  if (tabId) return tabId
  const key = 'noshow.visit'
  try {
    const stored = sessionStorage.getItem(key)
    tabId = stored && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(stored)
      ? stored : newId()
    sessionStorage.setItem(key, tabId)
  } catch {
    // Browsers with storage disabled still share an ID across Vue routes.
    tabId ??= newId()
  }
  return tabId
}

function newId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6]! & 15) | 64
  bytes[8] = (bytes[8]! & 63) | 128
  const value = Array.from(bytes, v => v.toString(16).padStart(2, '0')).join('')
  return [value.slice(0, 8), value.slice(8, 12), value.slice(12, 16), value.slice(16, 20), value.slice(20)].join('-')
}

export function usePresence() {
  if (GUIDE_DATA_SOURCE === 'STATIC') return
  const id = visitId()
  let timer: number | undefined
  let pending: AbortController | undefined

  function stop() {
    clearTimeout(timer)
    pending?.abort()
    pending = undefined
  }

  async function refresh() {
    stop()
    if (document.hidden) return
    const control = new AbortController()
    pending = control
    const timeout = window.setTimeout(() => control.abort(), 7000)
    let delay = 15_000
    try {
      const result = await request<{ online: number }>('/api/public/presence', {
        headers: { 'X-Noshow-Visit': id },
        credentials: 'omit',
        cache: 'no-store',
        signal: control.signal,
      })
      if (pending !== control) return
      if (!Number.isInteger(result?.online)) throw new Error('Missing presence data')
      visitors.value = Math.max(1, result.online)
    } catch {
      if (pending !== control) return
      visitors.value = 1
      delay = 60_000
    } finally {
      clearTimeout(timeout)
      if (pending === control) {
        pending = undefined
        timer = window.setTimeout(refresh, delay)
      }
    }
  }

  function restored(event: PageTransitionEvent) {
    if (event.persisted) void refresh()
  }
  onMounted(() => {
    void refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pagehide', stop)
    window.addEventListener('pageshow', restored)
  })
  onUnmounted(() => {
    stop()
    visitors.value = 1
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('pagehide', stop)
    window.removeEventListener('pageshow', restored)
  })
}
