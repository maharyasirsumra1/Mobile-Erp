'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatCurrency, formatDate } from '@/lib/helpers'
import {
  History as HistoryIcon, Search, Filter, ShoppingCart, Truck,
  Receipt, TrendingUp, TrendingDown, ArrowUpDown, Download,
  ChevronLeft, ChevronRight, RefreshCw, Calendar,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type HistoryType = 'all' | 'sales' | 'purchases' | 'expenses'

const TYPE_CONFIG = {
  sale: {
    label: 'Sale',
    icon: ShoppingCart,
    color: 'text-emerald-600',
    bg: 'bg-emerald-100',
    badge: 'bg-emerald-100 text-emerald-700',
    amountColor: 'text-emerald-600',
  },
  purchase: {
    label: 'Purchase',
    icon: Truck,
    color: 'text-blue-600',
    bg: 'bg-blue-100',
    badge: 'bg-blue-100 text-blue-700',
    amountColor: 'text-blue-600',
  },
  expense: {
    label: 'Expense',
    icon: Receipt,
    color: 'text-rose-600',
    bg: 'bg-rose-100',
    badge: 'bg-rose-100 text-rose-700',
    amountColor: 'text-rose-600',
  },
}

// Quick date presets
const PRESETS = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'This Month', value: 'month' },
  { label: 'Last Month', value: 'last-month' },
  { label: 'This Year', value: 'year' },
  { label: 'Custom', value: 'custom' },
]

function getPresetDates(preset: string): { start: string; end: string } {
  const now = new Date()
  const today = now.toISOString().split('T')[0]

  switch (preset) {
    case 'today':
      return { start: today, end: today }
    case 'yesterday': {
      const y = new Date(now)
      y.setDate(y.getDate() - 1)
      const yStr = y.toISOString().split('T')[0]
      return { start: yStr, end: yStr }
    }
    case '7d': {
      const d = new Date(now)
      d.setDate(d.getDate() - 7)
      return { start: d.toISOString().split('T')[0], end: today }
    }
    case '30d': {
      const d = new Date(now)
      d.setDate(d.getDate() - 30)
      return { start: d.toISOString().split('T')[0], end: today }
    }
    case 'month': {
      const d = new Date(now.getFullYear(), now.getMonth(), 1)
      return { start: d.toISOString().split('T')[0], end: today }
    }
    case 'last-month': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const end = new Date(now.getFullYear(), now.getMonth(), 0)
      return { start: start.toISOString().split('T')[0], end: end.toISOString().split('T')[0] }
    }
    case 'year': {
      const d = new Date(now.getFullYear(), 0, 1)
      return { start: d.toISOString().split('T')[0], end: today }
    }
    default:
      return { start: new Date(now.setDate(now.getDate() - 30)).toISOString().split('T')[0], end: today }
  }
}

export default function History() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState<HistoryType>('all')
  const [search, setSearch] = useState('')
  const [preset, setPreset] = useState('30d')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [page, setPage] = useState(1)
  const LIMIT = 50

  const { start, end } = preset === 'custom'
    ? { start: customStart, end: customEnd }
    : getPresetDates(preset)

  const load = useCallback(async () => {
    if (preset === 'custom' && (!customStart || !customEnd)) return
    setLoading(true)
    try {
      const params = new URLSearchParams({
        type,
        startDate: start,
        endDate: end,
        search,
        page: String(page),
        limit: String(LIMIT),
      })
      const res = await fetch(`/api/history?${params}`)
      const d = await res.json()
      setData(d)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [type, start, end, search, page])

  useEffect(() => {
    setPage(1)
  }, [type, start, end, search])

  useEffect(() => {
    load()
  }, [load])

  const summary = data?.summary || {}
  const timeline: any[] = data?.timeline || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / LIMIT)

  const exportCSV = () => {
    if (!timeline.length) return
    const headers = ['Date', 'Type', 'Reference', 'Description', 'Amount', 'Details']
    const rows = timeline.map((item) => [
      new Date(item.date).toLocaleDateString(),
      item.type,
      item.reference,
      item.description,
      item.amount,
      JSON.stringify(item.details),
    ])
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `history-${start}-to-${end}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-sm">
            <HistoryIcon className="w-4 h-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Transaction History</h1>
            <p className="text-xs text-slate-500">All purchases, sales &amp; expenses in one place</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={load} variant="outline" size="sm" className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
          <Button onClick={exportCSV} variant="outline" size="sm" className="gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Total Sales</p>
              <p className="stat-card-value text-emerald-600">{formatCurrency(summary.totalSales || 0)}</p>
              <p className="stat-card-sub">{summary.count?.sales || 0} transactions</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0 shadow-sm">
              <ShoppingCart className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Total Purchases</p>
              <p className="stat-card-value text-blue-600">{formatCurrency(summary.totalPurchases || 0)}</p>
              <p className="stat-card-sub">{summary.count?.purchases || 0} transactions</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shrink-0 shadow-sm">
              <Truck className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Total Expenses</p>
              <p className="stat-card-value text-rose-600">{formatCurrency(summary.totalExpenses || 0)}</p>
              <p className="stat-card-sub">{summary.count?.expenses || 0} transactions</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shrink-0 shadow-sm">
              <Receipt className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Net Flow</p>
              <p className={`stat-card-value ${(summary.netFlow || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {formatCurrency(Math.abs(summary.netFlow || 0))}
              </p>
              <p className="stat-card-sub flex items-center gap-0.5">
                {(summary.netFlow || 0) >= 0
                  ? <TrendingUp className="w-3 h-3 text-emerald-500" />
                  : <TrendingDown className="w-3 h-3 text-rose-500" />}
                {(summary.netFlow || 0) >= 0 ? 'Positive' : 'Negative'}
              </p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0 shadow-sm">
              <ArrowUpDown className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="section-card-header">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <span className="section-card-title">Filters</span>
          </div>
        </div>
        <div className="p-3 flex flex-wrap gap-2 items-end">
          {/* Type filter */}
          <div className="flex gap-1">
            {(['all', 'sales', 'purchases', 'expenses'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
                  type === t
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Date preset */}
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <Select value={preset} onValueChange={setPreset}>
              <SelectTrigger className="h-8 text-xs w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRESETS.map((p) => (
                  <SelectItem key={p.value} value={p.value} className="text-xs">{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom dates */}
          {preset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-8 px-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-8 px-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
          )}

          {/* Search */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, name..."
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Timeline table */}
      <div className="section-card">
        <div className="section-card-header">
          <span className="section-card-title">
            {total} {type === 'all' ? 'transactions' : type} found
          </span>
          {total > LIMIT && (
            <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
          )}
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-10 text-center">
              <div className="w-8 h-8 border-2 border-violet-200 border-t-violet-600 rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500">Loading history...</p>
            </div>
          ) : timeline.length === 0 ? (
            <div className="p-10 text-center">
              <HistoryIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-500">No transactions found</p>
              <p className="text-xs text-slate-400 mt-1">Try changing the date range or filters</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th className="text-left">Date &amp; Time</th>
                  <th className="text-left">Type</th>
                  <th className="text-left">Reference</th>
                  <th className="text-left">Description</th>
                  <th className="text-left">Details</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {timeline.map((item, i) => {
                  const cfg = TYPE_CONFIG[item.type as keyof typeof TYPE_CONFIG]
                  const Icon = cfg.icon
                  return (
                    <tr key={`${item.type}-${item.id}-${i}`}>
                      <td className="whitespace-nowrap">
                        <p className="text-xs font-medium text-slate-800">
                          {new Date(item.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(item.date).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </td>
                      <td>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${cfg.badge}`}>
                          <Icon className="w-3 h-3" />
                          {cfg.label}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs font-mono font-medium text-slate-700">{item.reference}</span>
                      </td>
                      <td className="max-w-[200px]">
                        <p className="text-xs text-slate-800 truncate">{item.description}</p>
                      </td>
                      <td>
                        <DetailCell type={item.type} details={item.details} />
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <span className={`text-sm font-bold ${cfg.amountColor}`}>
                          {item.type === 'sale' ? '+' : '-'}{formatCurrency(item.amount)}
                        </span>
                        {item.type === 'sale' && item.details?.remainingAmount > 0 && (
                          <p className="text-[10px] text-amber-600">Due: {formatCurrency(item.details.remainingAmount)}</p>
                        )}
                        {item.type === 'purchase' && item.details?.remainingBalance > 0 && (
                          <p className="text-[10px] text-amber-600">Due: {formatCurrency(item.details.remainingBalance)}</p>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-3 py-2.5 border-t flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline" size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="h-7 px-2"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = Math.max(1, Math.min(page - 2 + i, totalPages - 4 + i))
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-7 h-7 text-xs rounded-lg transition ${
                      page === pageNum ? 'bg-violet-600 text-white font-semibold' : 'hover:bg-slate-100 text-slate-600'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
              <Button
                variant="outline" size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="h-7 px-2"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function DetailCell({ type, details }: { type: string; details: any }) {
  if (type === 'sale') {
    return (
      <div className="space-y-0.5">
        <div className="flex items-center gap-1">
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
            details.saleType === 'INSTALLMENT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
          }`}>
            {details.saleType}
          </span>
          <span className="text-[10px] text-slate-500">{details.itemCount} item{details.itemCount !== 1 ? 's' : ''}</span>
        </div>
        {details.cashier && <p className="text-[10px] text-slate-400">By: {details.cashier}</p>}
      </div>
    )
  }
  if (type === 'purchase') {
    return (
      <div className="space-y-0.5">
        <div className="flex items-center gap-1">
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
            details.paymentType === 'CREDIT' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
          }`}>
            {details.paymentType}
          </span>
          <span className="text-[10px] text-slate-500">{details.itemCount} item{details.itemCount !== 1 ? 's' : ''}</span>
        </div>
        {details.supplier && <p className="text-[10px] text-slate-400">{details.supplier}</p>}
      </div>
    )
  }
  if (type === 'expense') {
    return (
      <div className="space-y-0.5">
        {details.category && (
          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-rose-100 text-rose-700">
            {details.category}
          </span>
        )}
        {details.addedBy && <p className="text-[10px] text-slate-400">By: {details.addedBy}</p>}
      </div>
    )
  }
  return null
}
