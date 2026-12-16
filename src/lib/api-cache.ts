'use client'

// Instant screens on desktop: GET /api/* responses are cached briefly
// and duplicate in-flight requests are merged, so opening a module
// again shows data immediately instead of loading every time. Any
// create/update/delete clears the cache so data never goes stale
// after a change. Auth/notifications/search always go live.
const TTL = 30_000
const cache = new Map<string, { at: number; body: string; status: number }>()
const inflight = new Map<string, Promise<Response>>()
let installed = false

export function installApiCache() {
  if (installed || typeof window === 'undefined') return
  installed = true
  const original = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const method = (init?.method || (typeof input !== 'string' && !(input instanceof URL) ? input.method : 'GET') || 'GET').toUpperCase()
    const isApi = url.includes('/api/')
    const live = url.includes('/api/auth') || url.includes('/api/notifications') || url.includes('/api/search')
    if (!isApi || live) return original(input as any, init)
    if (method !== 'GET') {
      const res = await original(input as any, init)
      cache.clear()
      return res
    }
    const hit = cache.get(url)
    if (hit && Date.now() - hit.at < TTL) {
      return new Response(hit.body, { status: hit.status, headers: { 'Content-Type': 'application/json' } })
    }
    const pending = inflight.get(url)
    if (pending) return (await pending).clone()
    const promise = original(input as any, init).then(async (res) => {
      if (res.ok) {
        const body = await res.clone().text()
        cache.set(url, { at: Date.now(), body, status: res.status })
      }
      return res
    }).finally(() => inflight.delete(url))
    inflight.set(url, promise)
    return (await promise).clone()
  }
  window.addEventListener('erp:data-changed', () => cache.clear())
}
