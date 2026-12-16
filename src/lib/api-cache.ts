'use client'

// Instant screens: GET /api/* responses are cached and served immediately
// (stale-while-revalidate), duplicate in-flight requests are merged, and
// module data is prefetched in the background after login so the first
// open of every screen is instant too. Any create/update/delete clears
// the cache so data never goes stale after a change.
// Auth/notifications/search always go live.
const FRESH = 30_000
const STALE = 10 * 60_000
const cache = new Map<string, { at: number; body: string; status: number }>()
const inflight = new Map<string, Promise<Response>>()
let installed = false
let originalFetch: typeof fetch | null = null

function refresh(url: string) {
  if (!originalFetch || inflight.has(url)) return
  const promise = originalFetch(url).then(async (res) => {
    if (res.ok) cache.set(url, { at: Date.now(), body: await res.clone().text(), status: res.status })
    return res
  }).catch(() => new Response('{}', { status: 599 })).finally(() => inflight.delete(url))
  inflight.set(url, promise)
}

export function prefetchApi(urls: string[]) {
  // Warm the cache one by one in idle time; opening a screen then hits
  // the cache instead of waiting on Firestore.
  let i = 0
  const step = () => {
    if (i >= urls.length) return
    const url = urls[i++]
    const hit = cache.get(url)
    if (hit && Date.now() - hit.at < FRESH) { step(); return }
    refresh(url)
    const p = inflight.get(url)
    if (p) p.finally(() => setTimeout(step, 50))
    else step()
  }
  step()
}

export function installApiCache() {
  if (installed || typeof window === 'undefined') return
  installed = true
  const original = window.fetch.bind(window)
  originalFetch = original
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
    if (hit && Date.now() - hit.at < STALE) {
      // Serve instantly; refresh quietly in the background if aging.
      if (Date.now() - hit.at >= FRESH) refresh(url)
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
