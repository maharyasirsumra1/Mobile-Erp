'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'

export function useFetch<T>(url: string, deps: any[] = []): { data: T | null; loading: boolean; error: string | null; refetch: () => void } {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refetchKey, setRefetchKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((d) => {
        if (!cancelled) {
          setData(d)
          setError(null)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [url, refetchKey, ...deps])

  return {
    data,
    loading,
    error,
    refetch: () => setRefetchKey((k) => k + 1),
  }
}

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      <span className="ml-2 text-sm text-slate-500">{message}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <p className="text-sm text-rose-600 mb-2">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="text-xs text-emerald-600 hover:underline">
          Retry
        </button>
      )}
    </div>
  )
}

export function EmptyState({ message, icon: Icon }: { message: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {Icon && <Icon className="w-10 h-10 text-slate-300 mb-2" />}
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  )
}
