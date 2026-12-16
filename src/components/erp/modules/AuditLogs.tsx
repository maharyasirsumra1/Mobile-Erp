'use client'

import { useState, useEffect } from 'react'
import { formatDateTime } from '@/lib/helpers'
import { AlertCircle, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'

const ACTION_COLORS: Record<string, string> = {
  LOGIN: 'bg-blue-100 text-blue-700',
  SALE_CREATED: 'bg-emerald-100 text-emerald-700',
  SALE_EDITED: 'bg-amber-100 text-amber-700',
  SALE_CANCELLED: 'bg-rose-100 text-rose-700',
  PURCHASE_CREATED: 'bg-cyan-100 text-cyan-700',
  PAYMENT_RECEIVED: 'bg-emerald-100 text-emerald-700',
  EXPENSE_ADDED: 'bg-rose-100 text-rose-700',
  INSTALLMENT_CHANGED: 'bg-purple-100 text-purple-700',
  DISCOUNT_APPLIED: 'bg-amber-100 text-amber-700',
  PRICE_CHANGED: 'bg-yellow-100 text-yellow-700',
  STOCK_ADJUSTED: 'bg-orange-100 text-orange-700',
  RETURN_PROCESSED: 'bg-rose-100 text-rose-700',
  BACKUP_CREATED: 'bg-blue-100 text-blue-700',
  RESTORE_DONE: 'bg-cyan-100 text-cyan-700',
  SETTINGS_CHANGED: 'bg-slate-200 text-slate-700',
}

export default function AuditLogs() {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('/api/audit-logs').then(r => r.json()).then(d => setLogs(d.logs || [])).finally(() => setLoading(false))
  }, [])

  const filtered = logs.filter((l) => {
    if (!search) return true
    return l.action?.toLowerCase().includes(search.toLowerCase()) ||
      l.userName?.toLowerCase().includes(search.toLowerCase()) ||
      l.description?.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Audit Logs</h1>
        <p className="text-xs text-slate-500">Track all important system actions</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search logs..." className="pl-9" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <ScrollArea className="h-[calc(100vh-280px)]">
          <div className="divide-y">
            {loading && <div className="p-8 text-center text-sm text-slate-500">Loading...</div>}
            {!loading && filtered.length === 0 && (
              <div className="p-8 text-center">
                <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No logs found</p>
              </div>
            )}
            {!loading && filtered.map((l) => (
              <div key={l.id} className="p-4 hover:bg-slate-50">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-4 h-4 text-slate-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${ACTION_COLORS[l.action] || 'bg-slate-100 text-slate-700'}`}>
                        {l.action.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-slate-500">by</span>
                      <span className="text-xs font-medium">{l.userName || 'System'}</span>
                    </div>
                    <p className="text-sm text-slate-700">{l.description}</p>
                    {l.oldValue && l.newValue && (
                      <p className="text-xs text-slate-500 mt-1">
                        <span className="line-through">{l.oldValue}</span> → <span className="font-medium">{l.newValue}</span>
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(l.createdAt)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
