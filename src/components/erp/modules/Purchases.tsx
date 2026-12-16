'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatCurrency, formatDate, dateInputValue } from '@/lib/helpers'
import { Plus, Search, Truck, Eye, X, Smartphone, Package, ChevronRight, Check, ShoppingCart, RefreshCw, DollarSign, AlertCircle } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { validateFields, isValidImei, IMEI_ERROR, digitsOnly } from '@/lib/validation'

interface CatalogProduct {
  id: string
  name: string
  brand?: string
  model?: string
  variant?: string
  productType: string
  purchasePrice: number
  retailPrice: number
  quantity: number
  sku?: string
}

export default function Purchases() {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [viewing, setViewing] = useState<any>(null)
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/purchases?search=${encodeURIComponent(search)}`)
      const d = await res.json()
      setData(d)
    } catch { toast.error('Failed to load purchases') }
    finally { setLoading(false) }
  }, [search])

  useEffect(() => { load() }, [load])

  const purchases = data?.purchases || []
  const totalPurchases = purchases.reduce((a: number, p: any) => a + p.totalCost, 0)
  const totalOutstanding = purchases.reduce((a: number, p: any) => a + p.remainingBalance, 0)
  const totalMobiles = purchases.reduce((a: number, p: any) => a + (p._count?.mobiles || 0), 0)
  const paidPurchases = purchases.filter((p: any) => p.remainingBalance === 0).length

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-sm">
            <Truck className="w-5 h-5 text-white" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Purchases</h1>
            <p className="text-xs text-slate-500">Buy stock from suppliers — inventory updates automatically</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={load} variant="outline" size="sm" className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
          <Button onClick={() => setShowForm(true)} className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 shadow-sm gap-1.5" size="sm">
            <Plus className="w-3.5 h-3.5" /> New Purchase
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Total Spent</p>
              <p className="stat-card-value text-blue-700">{formatCurrency(totalPurchases)}</p>
              <p className="stat-card-sub">{purchases.length} invoices</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shrink-0 shadow-sm">
              <Truck className="w-4.5 h-4.5 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Outstanding</p>
              <p className={`stat-card-value ${totalOutstanding > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {formatCurrency(totalOutstanding)}
              </p>
              <p className="stat-card-sub">{paidPurchases} fully paid</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shrink-0 shadow-sm">
              <AlertCircle className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Invoices</p>
              <p className="stat-card-value text-violet-700">{purchases.length}</p>
              <p className="stat-card-sub">All time</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0 shadow-sm">
              <Package className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="stat-card-label">Mobiles Added</p>
              <p className="stat-card-value text-emerald-700">{totalMobiles}</p>
              <p className="stat-card-sub">IMEI tracked</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0 shadow-sm">
              <Smartphone className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by invoice number, supplier..."
            className="pl-9 h-10"
          />
        </div>
      </div>

      {/* Table */}
      <div className="section-card">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center">
              <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm text-slate-400">Loading purchases...</p>
            </div>
          ) : purchases.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-3">
                <Truck className="w-7 h-7 text-blue-300" />
              </div>
              <p className="text-sm font-semibold text-slate-600">No purchases yet</p>
              <p className="text-xs text-slate-400 mt-1">Click "New Purchase" to add stock from suppliers</p>
              <Button onClick={() => setShowForm(true)} className="mt-3 bg-gradient-to-r from-blue-500 to-cyan-600" size="sm">
                <Plus className="w-3.5 h-3.5 mr-1" /> New Purchase
              </Button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Supplier</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Paid</th>
                  <th className="text-right">Balance</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">View</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p: any) => (
                  <tr key={p.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setViewing(p)}>
                    <td>
                      <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {p.invoiceNumber}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shrink-0">
                          <Truck className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-xs font-medium text-slate-800">{p.supplier?.name}</span>
                      </div>
                    </td>
                    <td className="text-xs text-slate-500 whitespace-nowrap">{formatDate(p.date)}</td>
                    <td>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-medium">{p.items?.length || 0}</span>
                        <span className="text-[10px] text-slate-400">items</span>
                        {p._count?.mobiles > 0 && (
                          <span className="text-[9px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded-full font-medium">
                            {p._count.mobiles} mob
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="text-right">
                      <span className="text-sm font-bold text-slate-800">{formatCurrency(p.totalCost)}</span>
                    </td>
                    <td className="text-right">
                      <span className="text-xs font-medium text-emerald-600">{formatCurrency(p.paidAmount)}</span>
                    </td>
                    <td className="text-right">
                      {p.remainingBalance > 0 ? (
                        <span className="text-xs font-bold text-rose-600">{formatCurrency(p.remainingBalance)}</span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="text-center">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        p.remainingBalance <= 0
                          ? 'bg-emerald-100 text-emerald-700'
                          : p.paidAmount > 0
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}>
                        {p.remainingBalance <= 0 ? 'Paid' : p.paidAmount > 0 ? 'Partial' : 'Credit'}
                      </span>
                    </td>
                    <td className="text-center">
                      <Button
                        variant="ghost" size="sm"
                        className="h-7 w-7 p-0 hover:bg-blue-50 hover:text-blue-600"
                        onClick={(e) => { e.stopPropagation(); setViewing(p) }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showForm && <PurchaseForm onClose={() => setShowForm(false)} onSaved={load} />}
      {viewing && <PurchaseDetail purchase={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}

function PurchaseForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [catalog, setCatalog] = useState<CatalogProduct[]>([])
  const [form, setForm] = useState({
    supplierId: '', date: dateInputValue(), paymentType: 'CASH',
    tax: 0, discount: 0, deliveryCharges: 0, otherCharges: 0, paidAmount: 0,
    paymentMethod: 'CASH', accountType: 'CASH', notes: '',
  })
  const [items, setItems] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [catFilter, setCatFilter] = useState('ALL')
  const [brandFilter, setBrandFilter] = useState('ALL')
  const [catalogSearch, setCatalogSearch] = useState('')
  const [mobileTab, setMobileTab] = useState<'catalog' | 'cart'>('catalog')
  const [showAdvanced, setShowAdvanced] = useState(false)

  useEffect(() => {
    fetch('/api/suppliers').then(r => r.json()).then(d => setSuppliers(d.suppliers || []))
    fetch('/api/products?').then(r => r.json()).then(d => setCatalog(d.products || []))
  }, [])

  const brands = Array.from(new Set(catalog.filter((p) => p.brand).map((p) => p.brand as string))).sort()

  const filteredCatalog = catalog.filter((p) => {
    if (catFilter !== 'ALL' && p.productType !== catFilter) return false
    if (brandFilter !== 'ALL' && p.brand !== brandFilter) return false
    if (catalogSearch) {
      const q = catalogSearch.toLowerCase()
      return p.name.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q) || p.model?.toLowerCase().includes(q)
    }
    return true
  })

  const addItem = (product: CatalogProduct) => {
    const existing = items.find((it) => it.productId === product.id)
    if (existing) { toast.info(`${product.name} already in list`); return }
    setItems([...items, {
      productId: product.id, productName: product.name,
      brand: product.brand || '', model: product.model || '', variant: product.variant || '',
      productType: product.productType, isImeiTracked: product.productType === 'MOBILE',
      quantity: 1, imeiList: '', purchasePrice: product.purchasePrice || 0,
      sellingPrice: product.retailPrice || 0, additionalCost: 0, repairCost: 0,
      warrantyMonths: 6, ptaStatus: 'PENDING', condition: 'NEW',
    }])
    toast.success(`${product.name} added`)
    setMobileTab('cart')
  }

  const updateItem = (i: number, updates: any) => {
    const next = [...items]; next[i] = { ...next[i], ...updates }; setItems(next)
  }
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i))

  const subtotal = items.reduce((s, it) => {
    const imeiCount = it.imeiList ? it.imeiList.split('\n').filter((l: string) => l.trim()).length : 0
    const qty = it.isImeiTracked ? (imeiCount || it.quantity) : it.quantity
    return s + (Number(it.purchasePrice || 0) + Number(it.additionalCost || 0) + Number(it.repairCost || 0)) * qty
  }, 0)
  const totalCost = subtotal + Number(form.tax || 0) + Number(form.deliveryCharges || 0) + Number(form.otherCharges || 0) - Number(form.discount || 0)
  const totalItems = items.reduce((s, it) => {
    const imeiCount = it.imeiList ? it.imeiList.split('\n').filter((l: string) => l.trim()).length : 0
    return s + (it.isImeiTracked ? (imeiCount || it.quantity) : it.quantity)
  }, 0)

  const handleSave = async () => {
    if (!form.supplierId) { toast.error('Select a supplier'); return }
    if (items.length === 0) { toast.error('Add at least one product from catalog'); return }
    for (const it of items) for (const line of String(it.imeiList || '').split('\n').map((l: string) => l.trim()).filter(Boolean)) {
      if (!isValidImei(line)) { toast.error(IMEI_ERROR); return }
    }
    const apiItems: any[] = []
    for (const it of items) {
      const imeiLines = it.imeiList ? it.imeiList.split('\n').map((l: string) => l.trim()).filter(Boolean) : []
      if (it.isImeiTracked) {
        if (imeiLines.length > 0) {
          for (const imei of imeiLines) {
            apiItems.push({ isImeiTracked: true, productId: it.productId, productName: it.productName,
              brand: it.brand, model: it.model, variant: it.variant, imei1: imei, quantity: 1,
              purchasePrice: it.purchasePrice, additionalCost: it.additionalCost, repairCost: it.repairCost,
              sellingPrice: it.sellingPrice, warrantyMonths: it.warrantyMonths, ptaStatus: it.ptaStatus, condition: it.condition })
          }
        } else {
          apiItems.push({ isImeiTracked: false, productId: it.productId, productName: it.productName,
            brand: it.brand, model: it.model, variant: it.variant, quantity: it.quantity,
            purchasePrice: it.purchasePrice, additionalCost: it.additionalCost, repairCost: it.repairCost,
            sellingPrice: it.sellingPrice })
        }
      } else {
        apiItems.push({ isImeiTracked: false, productId: it.productId, productName: it.productName,
          quantity: it.quantity, purchasePrice: it.purchasePrice, additionalCost: it.additionalCost,
          repairCost: it.repairCost, sellingPrice: it.sellingPrice })
      }
    }
    setSaving(true)
    try {
      const res = await fetch('/api/purchases', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, date: new Date(form.date), items: apiItems, paidAmount: form.paymentType === 'CREDIT' ? 0 : (form.paidAmount || totalCost) }) })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      toast.success(`Purchase ${data.invoiceNumber} — stock added!`)
      window.dispatchEvent(new Event('erp:data-changed'))
      onSaved(); onClose()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] w-full md:max-w-5xl max-h-[95vh] overflow-hidden flex flex-col p-0 gap-0">
        {/* Gradient header banner */}
        <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-purple-600 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-white">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-base font-bold">New Purchase — Buy Stock</p>
              <p className="text-[11px] text-white/80">Select catalog products, set prices, add to inventory</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-white text-xs">
            <div className="bg-white/20 px-2.5 py-1 rounded-lg backdrop-blur">
              <span className="opacity-80">Items:</span> <span className="font-bold">{totalItems}</span>
            </div>
            <div className="bg-white/20 px-2.5 py-1 rounded-lg backdrop-blur">
              <span className="opacity-80">Total:</span> <span className="font-bold">{formatCurrency(totalCost)}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sidebar-scroll p-3 sm:p-4 space-y-3">
          {/* Section 1: Purchase Info Card */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-3 py-2 border-b border-slate-200">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-slate-700 to-slate-900 text-white flex items-center justify-center text-[10px]">1</span>
                Purchase Information
              </p>
            </div>
            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Supplier *</Label>
                <Select value={form.supplierId} onValueChange={(v) => setForm({ ...form, supplierId: v })}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select supplier..." /></SelectTrigger>
                  <SelectContent>{suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Purchase Date</Label>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="h-9" />
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Payment Type</Label>
                <Select value={form.paymentType} onValueChange={(v) => setForm({ ...form, paymentType: v })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash (Full Payment)</SelectItem>
                    <SelectItem value="CREDIT">Credit (Unpaid)</SelectItem>
                    <SelectItem value="PARTIAL">Partial Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Payment Method</Label>
                <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v, accountType: v === 'CASH' ? 'CASH' : v === 'BANK' ? 'BANK' : v })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="BANK">Bank Transfer</SelectItem>
                    <SelectItem value="JAZZCASH">JazzCash</SelectItem>
                    <SelectItem value="EASYPAISA">Easypaisa</SelectItem>
                    <SelectItem value="CARD">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          {/* Mobile tab switcher */}
          <div className="lg:hidden grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button onClick={() => setMobileTab('catalog')} className={`py-2 rounded-md text-xs font-semibold transition ${mobileTab === 'catalog' ? 'bg-white shadow-sm text-violet-600' : 'text-slate-500'}`}>Catalog ({filteredCatalog.length})</button>
            <button onClick={() => setMobileTab('cart')} className={`py-2 rounded-md text-xs font-semibold transition relative ${mobileTab === 'cart' ? 'bg-white shadow-sm text-violet-600' : 'text-slate-500'}`}>
              Cart ({items.length})
              {items.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] flex items-center justify-center font-bold">{items.length}</span>}
            </button>
          </div>

          {/* Section 2: Catalog + Cart side-by-side on desktop, tabbed on mobile */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
            {/* Catalog Browser */}
            <div className={`${mobileTab === 'cart' ? 'hidden' : 'flex'} lg:flex lg:col-span-3 bg-white rounded-xl border border-slate-200 flex-col overflow-hidden`}>
              <div className="bg-slate-50 px-3 py-2 border-b border-slate-200">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-md bg-gradient-to-br from-violet-500 to-purple-600 text-white flex items-center justify-center text-[10px]">2</span>
                  Product Catalog
                </p>
              </div>
              <div className="p-2.5 border-b bg-slate-50/30 space-y-2 shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input value={catalogSearch} onChange={(e) => setCatalogSearch(e.target.value)} placeholder="Search products..." className="pl-9 h-9 text-sm" />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <PFilterChip active={catFilter === 'ALL'} onClick={() => { setCatFilter('ALL'); setBrandFilter('ALL') }} label="All" count={catalog.length} />
                  <PFilterChip active={catFilter === 'MOBILE'} onClick={() => { setCatFilter('MOBILE'); setBrandFilter('ALL') }} label="Mobiles" icon={Smartphone} count={catalog.filter(p => p.productType === 'MOBILE').length} />
                  <PFilterChip active={catFilter === 'ACCESSORY'} onClick={() => { setCatFilter('ACCESSORY'); setBrandFilter('ALL') }} label="Accessories" icon={Package} count={catalog.filter(p => p.productType === 'ACCESSORY').length} />
                </div>
                {catFilter === 'MOBILE' && brands.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    <PFilterChip active={brandFilter === 'ALL'} onClick={() => setBrandFilter('ALL')} label="All Brands" small />
                    {brands.map((b) => <PFilterChip key={b} active={brandFilter === b} onClick={() => setBrandFilter(b)} label={b} small />)}
                  </div>
                )}
              </div>
              <div className="flex-1 overflow-y-auto sidebar-scroll p-2 space-y-1.5 min-h-[200px] lg:min-h-0 lg:max-h-[45vh]">
                {filteredCatalog.length === 0 && (
                  <div className="text-center py-8">
                    <Package className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                    <p className="text-xs text-slate-500 font-medium">No products in catalog</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Add products first in Product Catalog</p>
                  </div>
                )}
                {filteredCatalog.map((p) => {
                  const inList = items.find((it) => it.productId === p.id)
                  return (
                    <button key={p.id} onClick={() => addItem(p)} disabled={!!inList}
                      className={`w-full p-2.5 rounded-lg border text-left transition flex items-center gap-2.5 ${inList ? 'border-emerald-200 bg-emerald-50/50 opacity-60 cursor-not-allowed' : 'border-slate-200 hover:border-violet-400 hover:bg-violet-50/30 hover:shadow-sm'}`}>
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${p.productType === 'MOBILE' ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-gradient-to-br from-cyan-500 to-blue-600'}`}>
                        {p.productType === 'MOBILE' ? <Smartphone className="w-4 h-4 text-white" /> : <Package className="w-4 h-4 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate text-slate-900">{p.name}</p>
                        <p className="text-[10px] text-slate-500">
                          Buy: <span className="font-medium text-slate-700">{formatCurrency(p.purchasePrice)}</span>
                          {' • '} Sell: <span className="font-medium text-emerald-700">{formatCurrency(p.retailPrice)}</span>
                          {p.quantity > 0 && ` • Stock: ${p.quantity}`}
                        </p>
                      </div>
                      {inList ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <Plus className="w-4 h-4 text-slate-400 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Purchase Items */}
            <div className={`${mobileTab === 'catalog' ? 'hidden' : 'flex'} lg:flex lg:col-span-2 bg-white rounded-xl border border-slate-200 flex-col overflow-hidden`}>
              <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-[10px]">3</span>
                  Purchase Items
                </p>
                {items.length > 0 && <Button variant="ghost" size="sm" className="h-6 text-[10px] text-rose-600 hover:bg-rose-50" onClick={() => setItems([])}>Clear All</Button>}
              </div>
              <div className="flex-1 overflow-y-auto sidebar-scroll p-2 space-y-2 min-h-[200px] lg:min-h-0 lg:max-h-[45vh]">
                {items.length === 0 && (
                  <div className="text-center py-8">
                    <ShoppingCart className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                    <p className="text-xs text-slate-500 font-medium">No items added yet</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">← Click products from catalog</p>
                  </div>
                )}
                {items.map((it, i) => {
                  const imeiCount = it.imeiList ? it.imeiList.split('\n').filter((l: string) => l.trim()).length : 0
                  const qty = it.isImeiTracked ? (imeiCount || it.quantity) : it.quantity
                  const lineTotal = (Number(it.purchasePrice) + Number(it.additionalCost || 0) + Number(it.repairCost || 0)) * qty
                  return (
                    <div key={i} className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                      <div className="flex items-center gap-2 p-2 bg-slate-50 border-b border-slate-100">
                        <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${it.productType === 'MOBILE' ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-gradient-to-br from-cyan-500 to-blue-600'}`}>
                          {it.productType === 'MOBILE' ? <Smartphone className="w-3.5 h-3.5 text-white" /> : <Package className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold truncate text-slate-900">{it.productName}</p>
                          <p className="text-[10px] text-slate-500">{it.brand} {it.variant && `• ${it.variant}`}</p>
                        </div>
                        <button onClick={() => removeItem(i)} className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-1 rounded transition">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="p-2 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-[10px] text-slate-500 mb-0.5 block">Buy Price</Label>
                            <Input type="number" value={it.purchasePrice} onChange={(e) => updateItem(i, { purchasePrice: Number(e.target.value) })} className="h-8 text-xs font-medium" />
                          </div>
                          <div>
                            <Label className="text-[10px] text-slate-500 mb-0.5 block">Sell Price</Label>
                            <Input type="number" value={it.sellingPrice} onChange={(e) => updateItem(i, { sellingPrice: Number(e.target.value) })} className="h-8 text-xs font-medium" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-[10px] text-slate-500 mb-0.5 block">Additional Cost</Label>
                            <Input type="number" value={it.additionalCost} onChange={(e) => updateItem(i, { additionalCost: Number(e.target.value) })} className="h-8 text-xs" placeholder="0" />
                          </div>
                          <div className="bg-emerald-50 rounded-md p-1.5 border border-emerald-100">
                            <Label className="text-[10px] text-emerald-700 mb-0.5 block">Profit / unit</Label>
                            <p className="text-xs font-bold text-emerald-700 leading-8">
                              {formatCurrency((Number(it.sellingPrice) || 0) - (Number(it.purchasePrice) || 0) - (Number(it.additionalCost) || 0))}
                            </p>
                          </div>
                        </div>
                        {it.isImeiTracked ? (
                          <div className="bg-violet-50 rounded-md p-2 border border-violet-100">
                            <Label className="text-[10px] text-violet-700 mb-1 block font-semibold">
                              IMEI Numbers {imeiCount > 0 && <span className="bg-violet-200 px-1.5 py-0.5 rounded-full text-[9px] ml-1">{imeiCount}</span>}
                            </Label>
                            <Textarea value={it.imeiList} onChange={(e) => updateItem(i, { imeiList: e.target.value })} placeholder="One 15-digit IMEI per line..." className="text-[10px] font-mono h-16 bg-white" />
                            {imeiCount === 0 && (
                              <div className="flex items-center gap-2 mt-2">
                                <Label className="text-[10px] text-slate-500 shrink-0">Or bulk Qty:</Label>
                                <Input type="number" value={it.quantity} onChange={(e) => updateItem(i, { quantity: Number(e.target.value) })} className="h-7 w-20 text-xs" min={1} />
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <Label className="text-[10px] text-slate-500 mb-0.5 block">Quantity</Label>
                            <Input type="number" value={it.quantity} onChange={(e) => updateItem(i, { quantity: Number(e.target.value) })} className="h-8 text-xs font-medium" min={1} />
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-100">
                          <span className="text-slate-500">{qty} × {formatCurrency(Number(it.purchasePrice) + Number(it.additionalCost || 0) + Number(it.repairCost || 0))}</span>
                          <span className="font-bold text-slate-900 text-sm">{formatCurrency(lineTotal)}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Section 4: Cost breakdown + payment */}
          {items.length > 0 && (
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-3 py-2 border-b border-slate-200">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-md bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center text-[10px]">4</span>
                  Cost Summary & Payment
                </p>
              </div>
              <div className="p-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <button onClick={() => setShowAdvanced(!showAdvanced)} className="w-full flex items-center justify-between text-[11px] text-slate-500 hover:text-slate-700 font-medium p-1.5 rounded-lg hover:bg-slate-50">
                    <span className="flex items-center gap-1.5">
                      <ChevronRight className={`w-3 h-3 transition ${showAdvanced ? 'rotate-90' : ''}`} />
                      Tax, Discount & Charges
                    </span>
                    {(form.tax > 0 || form.discount > 0 || form.deliveryCharges > 0 || form.otherCharges > 0) && <span className="text-[10px] text-amber-600 font-semibold">Configured</span>}
                  </button>
                  {showAdvanced && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 bg-slate-50 rounded-lg border border-slate-200">
                      <div><Label className="text-[10px] text-slate-500 mb-0.5 block">Tax (+)</Label><Input type="number" value={form.tax || ''} onChange={(e) => setForm({ ...form, tax: Number(e.target.value) || 0 })} className="h-8 text-xs" placeholder="0" /></div>
                      <div><Label className="text-[10px] text-slate-500 mb-0.5 block">Discount (-)</Label><Input type="number" value={form.discount || ''} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) || 0 })} className="h-8 text-xs" placeholder="0" /></div>
                      <div><Label className="text-[10px] text-slate-500 mb-0.5 block">Delivery (+)</Label><Input type="number" value={form.deliveryCharges || ''} onChange={(e) => setForm({ ...form, deliveryCharges: Number(e.target.value) || 0 })} className="h-8 text-xs" placeholder="0" /></div>
                      <div><Label className="text-[10px] text-slate-500 mb-0.5 block">Other (+)</Label><Input type="number" value={form.otherCharges || ''} onChange={(e) => setForm({ ...form, otherCharges: Number(e.target.value) || 0 })} className="h-8 text-xs" placeholder="0" /></div>
                    </div>
                  )}
                  <div className="bg-slate-50 rounded-lg p-2.5 space-y-1 text-xs border border-slate-200">
                    <div className="flex justify-between"><span className="text-slate-600">Subtotal ({totalItems} items)</span><span className="font-medium">{formatCurrency(subtotal)}</span></div>
                    {form.tax > 0 && <div className="flex justify-between text-amber-600"><span>+ Tax</span><span>{formatCurrency(form.tax)}</span></div>}
                    {form.discount > 0 && <div className="flex justify-between text-rose-600"><span>- Discount</span><span>{formatCurrency(form.discount)}</span></div>}
                    {form.deliveryCharges > 0 && <div className="flex justify-between text-amber-600"><span>+ Delivery</span><span>{formatCurrency(form.deliveryCharges)}</span></div>}
                    {form.otherCharges > 0 && <div className="flex justify-between text-amber-600"><span>+ Other</span><span>{formatCurrency(form.otherCharges)}</span></div>}
                    <div className="flex justify-between font-bold text-sm pt-1 border-t border-slate-200"><span className="text-slate-900">Total Cost</span><span className="text-emerald-700">{formatCurrency(totalCost)}</span></div>
                  </div>
                </div>
                <div className="space-y-2">
                  {form.paymentType !== 'CREDIT' && (
                    <div className="bg-emerald-50 rounded-lg p-2.5 border border-emerald-200">
                      <Label className="text-[11px] font-semibold text-emerald-800 mb-1.5 block">Amount Paid</Label>
                      <Input type="number" value={form.paidAmount || ''} onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) || 0 })} className="h-10 text-base font-bold border-emerald-300 focus-visible:ring-emerald-500/30" placeholder={String(totalCost)} />
                      <div className="flex items-center justify-between mt-1.5 text-[10px]">
                        <button onClick={() => setForm({ ...form, paidAmount: totalCost })} className="text-emerald-700 hover:text-emerald-800 font-semibold hover:underline">Set Full Amount</button>
                        <span className="text-slate-600">Balance: <span className="font-bold text-rose-600">{formatCurrency(Math.max(0, totalCost - (form.paidAmount || 0)))}</span></span>
                      </div>
                    </div>
                  )}
                  {form.paymentType === 'CREDIT' && (
                    <div className="bg-rose-50 rounded-lg p-2.5 border border-rose-200 text-xs text-rose-800">
                      <p className="font-semibold mb-0.5">Credit Purchase</p>
                      <p>Total <span className="font-bold">{formatCurrency(totalCost)}</span> will be added to supplier's balance.</p>
                    </div>
                  )}
                  <div>
                    <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Notes (optional)</Label>
                    <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Reference, remarks..." className="text-xs h-12" />
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Sticky footer */}
        <div className="border-t border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="text-xs">
            <span className="text-slate-500">Total Cost: </span>
            <span className="font-bold text-emerald-700 text-base">{formatCurrency(totalCost)}</span>
            <span className="text-slate-400 ml-2 hidden sm:inline">({totalItems} items)</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || items.length === 0 || !form.supplierId} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25">
              {saving ? 'Saving...' : (<><Check className="w-4 h-4 mr-1" /> Save Purchase</>)}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function PurchaseDetail({ purchase, onClose }: { purchase: any; onClose: () => void }) {
  const [detail, setDetail] = useState<any>(null)
  useEffect(() => {
    fetch(`/api/purchases/${purchase.id}`).then(r => r.json()).then(d => setDetail(d.purchase))
  }, [purchase.id])

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center"><Truck className="w-4 h-4 text-white" /></div>
            Purchase {purchase.invoiceNumber}
          </DialogTitle>
        </DialogHeader>
        {!detail ? <div className="py-8 text-center text-sm text-slate-500">Loading...</div> : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              <Field label="Supplier" value={detail.supplier?.name} />
              <Field label="Date" value={formatDate(detail.date)} />
              <Field label="Payment Type" value={detail.paymentType} />
            </div>
            <div>
              <h4 className="font-bold text-xs mb-2">Items ({detail.items?.length})</h4>
              <div className="space-y-1.5">
                {detail.items?.map((it: any) => (
                  <div key={it.id} className="p-2 rounded-lg border border-slate-200 text-xs bg-slate-50/30">
                    <div className="flex justify-between">
                      <p className="font-semibold flex items-center gap-1">
                        {it.imei1 ? <Smartphone className="w-3.5 h-3.5 text-violet-600" /> : <Package className="w-3.5 h-3.5 text-cyan-600" />}
                        {it.productName}
                      </p>
                      <span className="font-bold">{formatCurrency(it.landedCost * it.quantity)}</span>
                    </div>
                    {it.imei1 && <p className="text-[10px] text-slate-500 font-mono">IMEI: {it.imei1}</p>}
                    <p className="text-[10px] text-slate-500">Cost: {formatCurrency(it.landedCost)} × {it.quantity}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-emerald-50 rounded-lg p-3 space-y-1 text-xs border border-emerald-100">
              <div className="flex justify-between"><span className="text-slate-600">Subtotal</span><span>{formatCurrency(detail.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">+ Charges</span><span>{formatCurrency(detail.tax + detail.deliveryCharges + detail.otherCharges)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">- Discount</span><span>-{formatCurrency(detail.discount)}</span></div>
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-emerald-200"><span>Total</span><span className="text-emerald-700">{formatCurrency(detail.totalCost)}</span></div>
              <div className="flex justify-between text-emerald-600"><span>Paid</span><span>{formatCurrency(detail.paidAmount)}</span></div>
              {detail.remainingBalance > 0 && <div className="flex justify-between text-rose-600 font-bold"><span>Balance</span><span>{formatCurrency(detail.remainingBalance)}</span></div>}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return <div className="p-2 rounded-lg bg-slate-50 border border-slate-100"><p className="text-[10px] text-slate-500">{label}</p><p className="text-xs font-semibold text-slate-900">{value || '-'}</p></div>
}

function PFilterChip({ active, onClick, label, icon: Icon, small, count }: { active: boolean; onClick: () => void; label: string; icon?: any; small?: boolean; count?: number }) {
  return (
    <button onClick={onClick} className={`shrink-0 inline-flex items-center gap-1 ${small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'} rounded-full font-medium transition ${active ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
      {Icon && <Icon className={small ? 'w-2.5 h-2.5' : 'w-3 h-3'} />}
      {label}
      {count !== undefined && <span className={`text-[9px] px-1 rounded-full ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{count}</span>}
    </button>
  )
}
