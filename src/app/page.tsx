'use client'

import { useEffect, useState } from 'react'
import Login from '@/components/erp/Login'
import AppShell from '@/components/erp/AppShell'

export default function Home() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let attempts = 0
    const maxAttempts = 30 // wait up to 30 seconds for server to start

    const tryAuth = () => {
      fetch('/api/auth')
        .then(r => {
          if (!r.ok) return { user: null }
          return r.json()
        })
        .then(data => {
          setUser(data?.user || null)
          setLoading(false)
        })
        .catch(() => {
          attempts++
          if (attempts < maxAttempts) {
            setTimeout(tryAuth, 300)
          } else {
            setLoading(false)
          }
        })
    }

    tryAuth()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-800 border-t-emerald-400 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-400">Loading Mobile Shop ERP...</p>
        </div>
      </div>
    )
  }

  if (!user) return <Login />
  return <AppShell user={user} />
}
