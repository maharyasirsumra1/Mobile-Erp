'use client'

import { useState, useEffect } from 'react'
import { useFetch } from '../ui/helpers'
import { formatCurrency, formatDate, formatDateTime, MOBILE_STATUS } from '@/lib/helpers'
import { Smartphone, Search, Eye, AlertTriangle, Boxes, TrendingUp, DollarSign, Package, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { motion } from 'framer-motion'

const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: 'bg-emerald-100 text-emerald-700',
  RESERVED: 'bg-amber-100 text-amber-700',
  SOLD: 'bg-blue-100 text-blue-700',
  INSTALLMENT: 'bg-purple-100 text-purple-700',
  RETURNED: 'bg-orange-100 text-orange-700',
  DAMAGED: 'bg-rose-100 text-rose-700',
  REPAIR: 'bg-yellow-100 text-yellow-700',
  WARRANTY: 'bg-indigo-100 text-indigo-700',
  LOST: 'bg-slate-200 text-slate-700',
  EXCHANGE: 'bg-cyan-100 text-cyan-700',
}
const STATUS_GRADIENT: Record<string, string> = {
  AVAILABLE: 'from-emerald-500 to-teal-600',
  RESERVED: 'from-amber-500 to-orange-600',
  SOLD: 'from-blue-500 to-cyan-600',
  INSTALLMENT: 'from-purple-500 to-fuchsia-600',
  RETURNED: 'from-orange-500 to-red-600',
  DAMAGED: 'from-rose-500 to-pink-600',
  REPAIR: 'from-yellow-500 to-amber-600',
  WARRANTY: 'from-indigo-500 to-violet-600',
  LOST: 'from-slate-500 to-slate-700',
  EXCHANGE: 'from-cyan-500 to-blue-600',
}

export default function MobileInventory() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selected, setSelected] = useState<any>(null)
  const [tab, setTab] = useState('all') // Default to 'all' tab — shows everything
  // Fetch mobiles (IMEI-tracked + bulk) and products (accessories) together
  const { data, loading, refetch } = useFetch<any>(`/api/mobiles?search=${encodeURIComponent(search)}&status=${statusFilter === 'ALL' ? '' : statusFilter}`, [search, statusFilter])

  const mobiles = data?.mobiles || [] // IMEI-tracked individual mobiles
  const bulkMobiles = (data?.bulkMobiles || []).filter((p: any) => p.productType === 'MOBILE') // Bulk mobile products
  const accessories = (data?.bulkMobiles || []).filter((p: any) => p.productType === 'ACCESSORY') // Accessory products

  // Mobile stock counts (IMEI + bulk)
  const totalMobileStock = mobiles.length + bulkMobiles.reduce((a: number, p: any) => a + (p.quantity || 0), 0)
  const availableImeiCount = mobiles.filter((m: any) => m.status === 'AVAILABLE').length
  const soldImeiCount = mobiles.filter((m: any) => m.status === 'SOLD').length
  const installmentImeiCount = mobiles.filter((m: any) => m.status === 'INSTALLMENT').length
  const bulkMobileQty = bulkMobiles.reduce((a: number, p: any) => a + (p.quantity || 0), 0)

  // Stock values
  const imeiStockValue = mobiles.filter((m: any) => m.status === 'AVAILABLE').reduce((a: number, m: any) => a + (m.landedCost || 0), 0)
  const bulkMobileValue = bulkMobiles.reduce((a: number, p: any) => a + ((p.landedCost || p.purchasePrice || 0) * (p.quantity || 0)), 0)
  const accessoryStockValue = accessories.reduce((a: number, p: any) => a + ((p.landedCost || p.purchasePrice || 0) * (p.quantity || 0)), 0)
  const totalStockValue = imeiStockValue + bulkMobileValue + accessoryStockValue
  const mobileStockValue = imeiStockValue + bulkMobileValue

  // Combined stock for "All" tab
  const allStockRows: any[] = [
    ...bulkMobiles.map((p: any) => ({
      id: p.id, type: 'MOBILE', subType: 'Bulk Mobile',
      name: p.name, brand: p.brand || '—', model: p.model || '—', variant: p.variant || '',
      stockQty: p.quantity, landedCost: p.landedCost || p.purchasePrice || 0,
      retailPrice: p.retailPrice || 0,
      stockValue: (p.landedCost || p.purchasePrice || 0) * (p.quantity || 0),
      potentialProfit: ((p.retailPrice || 0) - (p.landedCost || p.purchasePrice || 0)) * (p.quantity || 0),
      minStock: p.minStock || 5, sku: p.sku || '',
      isLowStock: p.quantity > 0 && p.quantity <= (p.minStock || 5),
      isOutOfStock: p.quantity <= 0, isBulk: true,
    })),
    ...accessories.map((p: any) => ({
      id: p.id, type: 'ACCESSORY', subType: 'Accessory',
      name: p.name, brand: p.brand || '—', model: p.model || '—', variant: p.variant || '',
      stockQty: p.quantity, landedCost: p.landedCost || p.purchasePrice || 0,
      retailPrice: p.retailPrice || 0,
      stockValue: (p.landedCost || p.purchasePrice || 0) * (p.quantity || 0),
      potentialProfit: ((p.retailPrice || 0) - (p.landedCost || p.purchasePrice || 0)) * (p.quantity || 0),
      minStock: p.minStock || 5, sku: p.sku || '',
      isLowStock: p.quantity > 0 && p.quantity <= (p.minStock || 5),
      isOutOfStock: p.quantity <= 0, isBulk: false,
    })),
  ]

  // Filter all stock by search
  const filteredAllStock = search
    ? allStockRows.filter((r) => {
        const q = search.toLowerCase()
        return r.name?.toLowerCase().includes(q) || r.brand?.toLowerCase().includes(q) || r.sku?.toLowerCase().includes(q)
      })
    : allStockRows

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-sm">
            <Boxes className="w-4 h-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Stock Inventory</h1>
            <p className="text-xs text-slate-500">Mobiles & accessories stock management</p>
          </div>
        </div>
      </div>

      {/* Summary cards — 5 cards showing complete stock breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <SummaryCard label="Total Mobile Stock" value={String(totalMobileStock)} sub={`${availableImeiCount} IMEI • ${bulkMobileQty} bulk`} icon={Smartphone} gradient="from-violet-500 to-purple-600" />
        <SummaryCard label="Accessories" value={String(accessories.length)} sub={`${accessories.reduce((a: number, p: any) => a + (p.quantity || 0), 0)} units`} icon={Package} gradient="from-cyan-500 to-blue-600" />
        <SummaryCard label="Total Stock Value" value={formatCurrency(totalStockValue)} sub="at cost price" icon={DollarSign} gradient="from-emerald-500 to-teal-600" />
        <SummaryCard label="Mobile Stock Value" value={formatCurrency(mobileStockValue)} sub={`${availableImeiCount} IMEI avail`} icon={TrendingUp} gradient="from-amber-500 to-orange-600" />
        <SummaryCard label="Accessory Value" value={formatCurrency(accessoryStockValue)} sub={`${accessories.filter((p: any) => p.quantity <= 0).length} out • ${accessories.filter((p: any) => p.quantity > 0 && p.quantity <= (p.minStock || 5)).length} low`} icon={Package} gradient="from-rose-500 to-pink-600" />
      </div>

      {/* Global search — optional filtering */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search across all stock (name, brand, IMEI, SKU)..." className="pl-9 h-9" />
        </div>
      </div>

      {/* Tabs: All Stock | Mobiles | Accessories */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-3 w-full h-9">
          <TabsTrigger value="all" className="text-xs gap-1.5">
            <Boxes className="w-3.5 h-3.5" /> All ({allStockRows.length})
          </TabsTrigger>
          <TabsTrigger value="mobiles" className="text-xs gap-1.5">
            <Smartphone className="w-3.5 h-3.5" /> Mobiles ({bulkMobiles.length + mobiles.length})
          </TabsTrigger>
          <TabsTrigger value="accessories" className="text-xs gap-1.5">
            <Package className="w-3.5 h-3.5" /> Accessories ({accessories.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: All Stock — combined view */}
        <TabsContent value="all" className="mt-2">
          <div className="section-card">
            <div className="section-card-header flex items-center justify-between">
              <h3 className="section-card-title">All Stock ({filteredAllStock.length})</h3>
              <span className="text-[11px] text-slate-500">
                Total: <span className="font-bold text-amber-600">{formatCurrency(filteredAllStock.reduce((a, r) => a + (r.stockValue || 0), 0))}</span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr>
                  <th>Product</th><th className="text-center">Type</th><th>Brand / Model</th>
                  <th className="text-center">Stock</th><th className="text-center">Status</th>
                  <th className="text-right">Cost</th><th className="text-right">Sell Price</th>
                  <th className="text-right">Stock Value</th><th className="text-right">Profit</th>
                </tr></thead>
                <tbody>
                  {filteredAllStock.length === 0 && (
                    <tr><td colSpan={9} className="text-center py-8">
                      <Package className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">No stock found</p>
                      <p className="text-[11px] text-slate-400 mt-1">Buy stock via Purchases → New Purchase</p>
                    </td></tr>
                  )}
                  {filteredAllStock.map((s: any) => (
                    <tr key={`${s.type}-${s.id}`} className="hover:bg-slate-50">
                      <td>
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${s.type === 'MOBILE' ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-gradient-to-br from-cyan-500 to-blue-600'}`}>
                            {s.type === 'MOBILE' ? <Smartphone className="w-3.5 h-3.5 text-white" /> : <Package className="w-3.5 h-3.5 text-white" />}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">{s.name}</p>
                            {s.sku && <p className="text-[10px] text-slate-500 font-mono">{s.sku}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="text-center">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${s.type === 'MOBILE' ? 'bg-violet-100 text-violet-700' : 'bg-cyan-100 text-cyan-700'}`}>
                          {s.subType}
                        </span>
                      </td>
                      <td className="text-slate-600">
                        <p className="font-medium">{s.brand}</p>
                        <p className="text-[10px] text-slate-400">{s.model} {s.variant && `• ${s.variant}`}</p>
                      </td>
                      <td className="text-center font-bold">{s.stockQty}</td>
                      <td className="text-center">
                        {s.isOutOfStock ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-100 text-rose-700">Out</span>
                        : s.isLowStock ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700">Low</span>
                        : <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-700">In Stock</span>}
                      </td>
                      <td className="text-right text-slate-600 whitespace-nowrap">{formatCurrency(s.landedCost)}</td>
                      <td className="text-right font-medium whitespace-nowrap">{formatCurrency(s.retailPrice)}</td>
                      <td className="text-right font-bold text-amber-600 whitespace-nowrap">{formatCurrency(s.stockValue)}</td>
                      <td className="text-right font-medium text-emerald-600 whitespace-nowrap">{formatCurrency(s.potentialProfit)}</td>
                    </tr>
                  ))}
                </tbody>
                {filteredAllStock.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                      <td colSpan={7} className="text-right text-slate-700">Total Stock Value →</td>
                      <td className="text-right text-amber-700">{formatCurrency(filteredAllStock.reduce((a, r) => a + (r.stockValue || 0), 0))}</td>
                      <td className="text-right text-emerald-700">{formatCurrency(filteredAllStock.reduce((a, r) => a + (r.potentialProfit || 0), 0))}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Mobiles (bulk + IMEI) */}
        <TabsContent value="mobiles" className="mt-2 space-y-3">
          {/* Bulk mobile products */}
          <div className="section-card">
            <div className="section-card-header">
              <h3 className="section-card-title">Bulk Mobile Stock ({bulkMobiles.length} products, {bulkMobileQty} units)</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr>
                  <th>Product</th><th>Brand</th><th>Model</th>
                  <th className="text-center">Stock</th><th className="text-center">Status</th>
                  <th className="text-right">Cost</th><th className="text-right">Sell</th>
                  <th className="text-right">Stock Value</th><th className="text-right">Profit</th>
                </tr></thead>
                <tbody>
                  {bulkMobiles.length === 0 && <tr><td colSpan={9} className="text-center py-8 text-slate-400 text-xs">No bulk mobile stock — buy stock via Purchases</td></tr>}
                  {bulkMobiles.map((p: any) => {
                    const stockVal = (p.landedCost || p.purchasePrice || 0) * (p.quantity || 0)
                    const profit = ((p.retailPrice || 0) - (p.landedCost || p.purchasePrice || 0)) * (p.quantity || 0)
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
                              <Smartphone className="w-3.5 h-3.5 text-white" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">{p.name}</p>
                              {p.sku && <p className="text-[10px] text-slate-500 font-mono">{p.sku}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="text-slate-600">{p.brand || '—'}</td>
                        <td className="text-slate-600">{p.model || '—'}</td>
                        <td className="text-center font-bold">{p.quantity}</td>
                        <td className="text-center">
                          {p.quantity <= 0 ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-100 text-rose-700">Out</span>
                          : p.quantity <= (p.minStock || 5) ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700">Low</span>
                          : <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-700">In Stock</span>}
                        </td>
                        <td className="text-right text-slate-600 whitespace-nowrap">{formatCurrency(p.landedCost || p.purchasePrice)}</td>
                        <td className="text-right font-medium whitespace-nowrap">{formatCurrency(p.retailPrice)}</td>
                        <td className="text-right font-bold text-amber-600 whitespace-nowrap">{formatCurrency(stockVal)}</td>
                        <td className="text-right font-medium text-emerald-600 whitespace-nowrap">{formatCurrency(profit)}</td>
                      </tr>
                    )
                  })}
                </tbody>
                {bulkMobiles.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                      <td colSpan={7} className="text-right text-slate-700">Total →</td>
                      <td className="text-right text-amber-700">{formatCurrency(bulkMobileValue)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* IMEI-tracked individual mobiles */}
          <div className="section-card">
            <div className="section-card-header flex items-center justify-between">
              <h3 className="section-card-title">IMEI-Tracked Mobiles ({mobiles.length})</h3>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  {MOBILE_STATUS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 p-3">
              {loading && <div className="col-span-full text-center py-8 text-slate-500 text-sm">Loading...</div>}
              {!loading && mobiles.length === 0 && (
                <div className="col-span-full bg-white rounded-lg border border-slate-200 p-8 text-center">
                  <Smartphone className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">No IMEI-tracked mobiles</p>
                  <p className="text-[11px] text-slate-400 mt-1">IMEI mobiles appear here after purchase</p>
                </div>
              )}
              {!loading && mobiles.map((m: any, idx: number) => (
                <motion.button
                  key={m.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                  onClick={() => setSelected(m)}
                  className="bg-white rounded-lg border border-slate-200 p-3 hover:shadow-sm hover:border-slate-300 transition-all text-left group"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${STATUS_GRADIENT[m.status] || 'from-slate-400 to-slate-600'} flex items-center justify-center shrink-0 shadow-sm`}>
                      <Smartphone className="w-4 h-4 text-white" strokeWidth={2.2} />
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium shrink-0 ${STATUS_COLORS[m.status] || 'bg-slate-100'}`}>
                      {m.status}
                    </span>
                  </div>
                  <p className="font-semibold text-xs text-slate-900 truncate">{m.brand} {m.model}</p>
                  <p className="text-[10px] text-slate-500 truncate">{m.variant} {m.color && `• ${m.color}`}</p>
                  <p className="text-[9px] text-slate-400 font-mono mt-0.5 truncate">IMEI: {m.imei1}</p>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                    <div>
                      <p className="text-[9px] text-slate-400">Cost / Sell</p>
                      <p className="text-[10px] font-medium text-slate-700">{formatCurrency(m.landedCost)} / {formatCurrency(m.sellingPrice)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] text-slate-400">Profit</p>
                      <p className="text-[10px] font-bold text-emerald-600">{formatCurrency(m.sellingPrice - m.landedCost)}</p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Accessories */}
        <TabsContent value="accessories" className="mt-2">
          <div className="section-card">
            <div className="section-card-header flex items-center justify-between">
              <h3 className="section-card-title">Accessories Stock ({accessories.length} items)</h3>
              <span className="text-[10px] text-slate-500">Total: {accessories.reduce((a: number, s: any) => a + (s.quantity || 0), 0)} units • Value: {formatCurrency(accessoryStockValue)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr>
                  <th>Product</th><th>Brand</th><th className="text-center">Stock</th>
                  <th className="text-center">Status</th><th className="text-right">Cost</th>
                  <th className="text-right">Sell Price</th><th className="text-right">Stock Value</th>
                  <th className="text-right">Profit</th>
                </tr></thead>
                <tbody>
                  {accessories.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-slate-400 text-xs">No accessories in stock — buy stock via Purchases</td></tr>}
                  {accessories.map((s: any) => {
                    const stockVal = (s.landedCost || s.purchasePrice || 0) * (s.quantity || 0)
                    const profit = ((s.retailPrice || 0) - (s.landedCost || s.purchasePrice || 0)) * (s.quantity || 0)
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shrink-0">
                              <Package className="w-3.5 h-3.5 text-white" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">{s.name}</p>
                              {s.sku && <p className="text-[10px] text-slate-500 font-mono">{s.sku}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="text-slate-600">{s.brand || '—'}</td>
                        <td className="text-center font-bold">{s.quantity}</td>
                        <td className="text-center">
                          {s.quantity <= 0 ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-100 text-rose-700">Out</span>
                          : s.quantity <= (s.minStock || 5) ? <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700">Low</span>
                          : <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-700">In Stock</span>}
                        </td>
                        <td className="text-right text-slate-600 whitespace-nowrap">{formatCurrency(s.landedCost || s.purchasePrice)}</td>
                        <td className="text-right font-medium whitespace-nowrap">{formatCurrency(s.retailPrice)}</td>
                        <td className="text-right font-bold text-amber-600 whitespace-nowrap">{formatCurrency(stockVal)}</td>
                        <td className="text-right font-medium text-emerald-600 whitespace-nowrap">{formatCurrency(profit)}</td>
                      </tr>
                    )
                  })}
                </tbody>
                {accessories.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                      <td colSpan={6} className="text-right text-slate-700">Total →</td>
                      <td className="text-right text-amber-700">{formatCurrency(accessoryStockValue)}</td>
                      <td className="text-right text-emerald-700">{formatCurrency(accessories.reduce((a: number, s: any) => a + (((s.retailPrice || 0) - (s.landedCost || s.purchasePrice || 0)) * (s.quantity || 0)), 0))}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {selected && <MobileDetail mobile={selected} onClose={() => setSelected(null)} onUpdated={refetch} />}
    </div>
  )
}

function SummaryCard({ label, value, sub, icon: Icon, gradient }: { label: string; value: string; sub?: string; icon: any; gradient: string }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="stat-card-label truncate">{label}</p>
          <p className="stat-card-value truncate">{value}</p>
          {sub && <p className="text-[10px] text-slate-400 truncate mt-0.5">{sub}</p>}
        </div>
        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 shadow-sm`}>
          <Icon className="w-4 h-4 text-white" strokeWidth={2.2} />
        </div>
      </div>
    </div>
  )
}

function MobileDetail({ mobile, onClose, onUpdated }: { mobile: any; onClose: () => void; onUpdated: () => void }) {
  const [detail, setDetail] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showStatusUpdate, setShowStatusUpdate] = useState(false)
  const [newStatus, setNewStatus] = useState(mobile.status)
  const [statusReason, setStatusReason] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/mobiles/${mobile.id}`).then(r => r.json()).then(d => setDetail(d.mobile)).finally(() => setLoading(false))
  }, [mobile.id])

  const updateStatus = async () => {
    setUpdating(true)
    try {
      const res = await fetch(`/api/mobiles/${mobile.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, statusReason }),
      })
      if (!res.ok) { toast.error('Failed to update'); return }
      toast.success(`Status changed to ${newStatus}`)
      setShowStatusUpdate(false)
      onUpdated()
      onClose()
    } catch {} finally { setUpdating(false) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${STATUS_GRADIENT[mobile.status] || 'from-slate-400 to-slate-600'} flex items-center justify-center shadow-sm`}>
              <Smartphone className="w-4 h-4 text-white" />
            </div>
            {mobile.brand} {mobile.model}
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ml-auto ${STATUS_COLORS[mobile.status]}`}>{mobile.status}</span>
          </DialogTitle>
        </DialogHeader>
        {loading ? <div className="py-8 text-center text-sm text-slate-500">Loading details...</div> : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              <Field label="IMEI 1" value={mobile.imei1} mono />
              <Field label="IMEI 2" value={mobile.imei2 || '-'} mono />
              <Field label="Brand" value={mobile.brand} />
              <Field label="Model" value={mobile.model} />
              <Field label="Variant" value={mobile.variant || '-'} />
              <Field label="PTA Status" value={mobile.ptaStatus} />
              <Field label="Purchase Price" value={formatCurrency(mobile.purchasePrice)} />
              <Field label="Landed Cost" value={formatCurrency(mobile.landedCost)} />
              <Field label="Selling Price" value={formatCurrency(mobile.sellingPrice)} />
              <Field label="Supplier" value={detail?.supplier?.name || '-'} />
              <Field label="Purchase Date" value={mobile.purchaseDate ? formatDate(mobile.purchaseDate) : '-'} />
              <Field label="Warranty" value={mobile.warrantyMonths ? `${mobile.warrantyMonths} months` : '-'} />
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Status</p>
                <Button variant="outline" size="sm" className="h-7 text-[10px]" onClick={() => setShowStatusUpdate(!showStatusUpdate)}>Change</Button>
              </div>
              {showStatusUpdate ? (
                <div className="space-y-2">
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{MOBILE_STATUS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input placeholder="Reason (optional)" value={statusReason} onChange={(e) => setStatusReason(e.target.value)} className="h-8 text-xs" />
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 h-8" onClick={() => setShowStatusUpdate(false)}>Cancel</Button>
                    <Button size="sm" className="flex-1 h-8 bg-gradient-to-r from-emerald-500 to-teal-600" onClick={updateStatus} disabled={updating}>{updating ? 'Updating...' : 'Update'}</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1 flex-wrap">
                  {['AVAILABLE', 'RESERVED', 'SOLD', 'INSTALLMENT', 'RETURNED', 'DAMAGED'].map((s, i, arr) => (
                    <div key={s} className="flex items-center">
                      <div className={`px-2 py-1 rounded-lg text-[10px] font-medium ${mobile.status === s ? STATUS_COLORS[s] : 'bg-white text-slate-400 border border-slate-200'}`}>{s}</div>
                      {i < arr.length - 1 && <span className="text-slate-300 mx-0.5">→</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {detail?.imeiHistory && detail.imeiHistory.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-2">IMEI History</p>
                <div className="space-y-1.5">
                  {detail.imeiHistory.map((h: any, idx: number) => (
                    <div key={h.id} className="flex items-start gap-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[9px] shrink-0 ${h.eventType === 'SOLD' ? 'bg-emerald-500' : h.eventType === 'PURCHASED' ? 'bg-blue-500' : h.eventType === 'INSTALLMENT_CREATED' ? 'bg-purple-500' : 'bg-slate-400'}`}>{idx + 1}</div>
                      <div className="flex-1 p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-slate-900">{h.eventType.replace(/_/g, ' ')}</p>
                          {h.amount > 0 && <span className="text-[10px] font-bold text-emerald-600">{formatCurrency(h.amount)}</span>}
                        </div>
                        <p className="text-[10px] text-slate-500">{h.description}</p>
                        <p className="text-[9px] text-slate-400">{formatDateTime(h.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return <div className="p-2 rounded-lg bg-slate-50 border border-slate-100"><p className="text-[10px] text-slate-500 mb-0.5">{label}</p><p className={`text-xs font-semibold text-slate-900 truncate ${mono ? 'font-mono' : ''}`}>{value}</p></div>
}
