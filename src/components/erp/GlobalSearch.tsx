'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, Smartphone, User, Truck, FileText, Package, CreditCard } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { formatCurrency } from '@/lib/helpers'

interface SearchResult {
  type: string
  id: string
  title: string
  subtitle?: string
  meta?: string
  value?: number
}

export default function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const { setView } = useAppStore()

  useEffect(() => {
    if (!open) {
      setQuery('')
      setResults([])
    }
  }, [open])

  useEffect(() => {
    if (!query || query.length < 2) {
      setResults([])
      return
    }
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data = await res.json()
        setResults(data.results || [])
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 200)
    return () => clearTimeout(timer)
  }, [query])

  const handleSelect = (r: SearchResult) => {
    const moduleMap: Record<string, string> = {
      mobile: 'mobiles',
      customer: 'customers',
      supplier: 'suppliers',
      sale: 'pos',
      product: 'products',
      installment: 'installments',
    }
    setView({ module: moduleMap[r.type] || 'dashboard', params: { id: r.id, type: r.type } })
    onOpenChange(false)
  }

  const iconFor = (type: string) => {
    switch (type) {
      case 'mobile': return <Smartphone className="w-4 h-4 text-emerald-600" />
      case 'customer': return <User className="w-4 h-4 text-blue-600" />
      case 'supplier': return <Truck className="w-4 h-4 text-amber-600" />
      case 'sale': return <FileText className="w-4 h-4 text-purple-600" />
      case 'product': return <Package className="w-4 h-4 text-cyan-600" />
      case 'installment': return <CreditCard className="w-4 h-4 text-rose-600" />
      default: return <Search className="w-4 h-4 text-slate-400" />
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 max-w-2xl gap-0 overflow-hidden">
        <div className="flex items-center gap-3 p-4 border-b">
          <Search className="w-5 h-5 text-slate-400" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by IMEI, customer name, phone, invoice number, product..."
            className="border-0 focus-visible:ring-0 text-base px-0"
          />
        </div>
        <ScrollArea className="h-96">
          {loading && (
            <div className="p-8 text-center text-sm text-slate-500">Searching...</div>
          )}
          {!loading && query.length < 2 && (
            <div className="p-8 text-center text-sm text-slate-500">
              Type at least 2 characters to search across the entire system
            </div>
          )}
          {!loading && query.length >= 2 && results.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500">No results found for "{query}"</div>
          )}
          {!loading && results.length > 0 && (
            <div className="py-2">
              {results.map((r, i) => (
                <button
                  key={i}
                  onClick={() => handleSelect(r)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-100 text-left transition"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    {iconFor(r.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{r.title}</p>
                    <p className="text-xs text-slate-500 truncate">{r.subtitle || 'No details'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {r.value !== undefined && r.value > 0 && (
                      <p className="text-sm font-medium text-emerald-700">{formatCurrency(r.value)}</p>
                    )}
                    {r.meta && <p className="text-[10px] text-slate-400 uppercase">{r.meta}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
