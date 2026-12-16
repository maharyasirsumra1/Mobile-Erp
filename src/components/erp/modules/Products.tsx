'use client'

import { useState } from 'react'
import { useFetch } from '../ui/helpers'
import { formatCurrency, getCurrencySymbol } from '@/lib/helpers'
import { Search, Plus, Package, Edit, Smartphone, Tag, Percent, TrendingUp, AlertTriangle, DollarSign } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { motion } from 'framer-motion'

export default function Products() {
  const [search, setSearch] = useState('')
  const [type, setType] = useState('ALL')
  const [editing, setEditing] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const { data, loading, refetch } = useFetch<any>(`/api/products?search=${encodeURIComponent(search)}&type=${type === 'ALL' ? '' : type}`, [search, type])

  const products = data?.products || []
  const categories = data?.categories || []

  const totalStock = products.reduce((a: number, p: any) => a + (p.quantity || 0), 0)
  const totalValue = products.reduce((a: number, p: any) => a + ((p.landedCost || p.purchasePrice || 0) * (p.quantity || 0)), 0)
  const lowStockCount = products.filter((p: any) => p.quantity > 0 && p.quantity <= (p.minStock || 5)).length
  const outOfStockCount = products.filter((p: any) => p.quantity <= 0).length
  const mobiles = products.filter((p: any) => p.productType === 'MOBILE')
  const accessories = products.filter((p: any) => p.productType === 'ACCESSORY')

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-sm">
            <Package className="w-4 h-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Product Catalog</h1>
            <p className="text-xs text-slate-500">Manage products — buy stock via Purchases</p>
          </div>
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-sm" size="sm">
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Product
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">Total Products</p><p className="stat-card-value">{products.length}</p><p className="text-[10px] text-slate-400">{mobiles.length} mobile • {accessories.length} acc.</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shrink-0 shadow-sm"><Package className="w-4 h-4 text-white" /></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">Total Stock Units</p><p className="stat-card-value">{totalStock}</p><p className="text-[10px] text-slate-400">across all products</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0 shadow-sm"><Smartphone className="w-4 h-4 text-white" /></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">Stock Value</p><p className="stat-card-value text-emerald-700">{formatCurrency(totalValue)}</p><p className="text-[10px] text-slate-400">at cost price</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0 shadow-sm"><DollarSign className="w-4 h-4 text-white" /></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">Stock Alerts</p><p className="stat-card-value text-rose-600">{outOfStockCount + lowStockCount}</p><p className="text-[10px] text-rose-500">{outOfStockCount} out • {lowStockCount} low</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shrink-0 shadow-sm"><AlertTriangle className="w-4 h-4 text-white" /></div>
          </div>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, brand, model, SKU..." className="pl-9 h-9" />
        </div>
        <div className="flex items-center gap-1.5">
          {(['ALL', 'MOBILE', 'ACCESSORY'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`px-2.5 py-1.5 rounded-full text-xs font-semibold transition ${
                type === t ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t === 'ALL' ? `All (${products.length})` : t === 'MOBILE' ? `Mobiles (${mobiles.length})` : `Accessories (${accessories.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Products grid — card view */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-12 text-center">
          <Package className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">No products yet</p>
          <p className="text-[11px] text-slate-500 mt-1 mb-3">Add products to your catalog, then buy stock via Purchases</p>
          <Button size="sm" onClick={() => { setEditing(null); setShowForm(true) }} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
            <Plus className="w-3.5 h-3.5 mr-1" /> Add First Product
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
          {products.map((p: any, idx: number) => {
            const profit = (p.retailPrice || 0) - (p.purchasePrice || 0)
            const stockVal = (p.landedCost || p.purchasePrice || 0) * (p.quantity || 0)
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                className="bg-white rounded-xl border border-slate-200 hover:shadow-md hover:border-slate-300 transition-all overflow-hidden group"
              >
                <div className={`h-1.5 ${p.productType === 'MOBILE' ? 'bg-gradient-to-r from-violet-500 to-purple-600' : 'bg-gradient-to-r from-cyan-500 to-blue-600'}`} />
                <div className="p-3">
                  <div className="flex items-start gap-2.5 mb-2">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 shadow-sm ${p.productType === 'MOBILE' ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-gradient-to-br from-cyan-500 to-blue-600'}`}>
                      {p.productType === 'MOBILE' ? <Smartphone className="w-5 h-5 text-white" /> : <Package className="w-5 h-5 text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-slate-900 truncate">{p.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{p.brand || 'No brand'} {p.model && `• ${p.model}`}</p>
                    </div>
                    <button onClick={() => { setEditing(p); setShowForm(true) }} className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition" aria-label={`Edit ${p.name}`}>
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {p.productType === 'MOBILE' && (p.ram || p.storage || p.color) && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {p.ram && <Badge variant="outline" className="text-[9px] bg-slate-50">{p.ram}</Badge>}
                      {p.storage && <Badge variant="outline" className="text-[9px] bg-slate-50">{p.storage}</Badge>}
                      {p.color && <Badge variant="outline" className="text-[9px] bg-slate-50">{p.color}</Badge>}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    {p.sku && <span className="text-[9px] text-slate-400 font-mono">SKU: {p.sku}</span>}
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${p.productType === 'MOBILE' ? 'bg-violet-100 text-violet-700' : 'bg-cyan-100 text-cyan-700'}`}>
                      {p.productType === 'MOBILE' ? 'Mobile' : 'Accessory'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                    <div className="bg-slate-50 rounded-lg p-2">
                      <p className="text-[9px] text-slate-500 uppercase">Buy Price</p>
                      <p className="font-bold text-slate-700">{formatCurrency(p.purchasePrice)}</p>
                    </div>
                    <div className="bg-emerald-50 rounded-lg p-2 border border-emerald-100">
                      <p className="text-[9px] text-emerald-700 uppercase">Sell Price</p>
                      <p className="font-bold text-emerald-700">{formatCurrency(p.retailPrice)}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${p.quantity <= 0 ? 'bg-rose-100 text-rose-700' : p.quantity <= (p.minStock || 5) ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {p.quantity} in stock
                    </span>
                    <div className="text-right">
                      <p className="text-[9px] text-slate-400">Profit/unit</p>
                      <p className="text-[11px] font-bold text-emerald-600">{formatCurrency(profit)}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {showForm && <ProductForm product={editing} categories={categories} onClose={() => setShowForm(false)} onSaved={refetch} />}
    </div>
  )
}

function ProductForm({ product, categories, onClose, onSaved }: { product: any; categories: any[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    categoryId: product?.categoryId || '',
    productType: product?.productType || 'MOBILE',
    brand: product?.brand || '',
    model: product?.model || '',
    variant: product?.variant || '',
    ram: product?.ram || '',
    storage: product?.storage || '',
    color: product?.color || '',
    purchasePrice: product?.purchasePrice || 0,
    retailPrice: product?.retailPrice || 0,
    wholesalePrice: product?.wholesalePrice || 0,
    minPrice: product?.minPrice || 0,
    minStock: product?.minStock || 5,
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name?.trim()) { toast.error('Product name is required'); return }
    if (form.purchasePrice < 0 || form.retailPrice < 0) { toast.error('Prices cannot be negative'); return }
    setSaving(true)
    try {
      const url = product ? `/api/products/${product.id}` : '/api/products'
      const method = product ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, quantity: product?.quantity || 0 }) })
      if (!res.ok) { const d = await res.json(); toast.error(d.error || 'Failed'); return }
      toast.success(product ? 'Product updated' : 'Product added to catalog')
      onSaved(); onClose()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  const profit = (form.retailPrice || 0) - (form.purchasePrice || 0)
  const profitPct = form.purchasePrice > 0 ? (profit / form.purchasePrice) * 100 : 0
  const marginColor = profit > 0 ? 'emerald' : profit < 0 ? 'rose' : 'slate'

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-sm">
              <Package className="w-4 h-4 text-white" />
            </div>
            <div>
              <p>{product ? 'Edit Product' : 'Add Product to Catalog'}</p>
              <p className="text-[11px] text-slate-500 font-normal">Product templates — buy stock via Purchases</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Section 1: Product Type */}
          <section>
            <Label className="text-xs font-bold text-slate-700 mb-1.5 block">1. Product Type</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setForm({ ...form, productType: 'MOBILE' })}
                className={`flex items-center gap-3 p-3 rounded-xl border-2 transition text-left ${form.productType === 'MOBILE' ? 'border-violet-500 bg-gradient-to-br from-violet-50 to-purple-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${form.productType === 'MOBILE' ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-slate-200'}`}>
                  <Smartphone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className={`text-sm font-semibold ${form.productType === 'MOBILE' ? 'text-violet-700' : 'text-slate-700'}`}>Mobile Phone</p>
                  <p className="text-[10px] text-slate-500">Bulk stock, IMEI at sale</p>
                </div>
              </button>
              <button
                onClick={() => setForm({ ...form, productType: 'ACCESSORY' })}
                className={`flex items-center gap-3 p-3 rounded-xl border-2 transition text-left ${form.productType === 'ACCESSORY' ? 'border-cyan-500 bg-gradient-to-br from-cyan-50 to-blue-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${form.productType === 'ACCESSORY' ? 'bg-gradient-to-br from-cyan-500 to-blue-600' : 'bg-slate-200'}`}>
                  <Package className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className={`text-sm font-semibold ${form.productType === 'ACCESSORY' ? 'text-cyan-700' : 'text-slate-700'}`}>Accessory</p>
                  <p className="text-[10px] text-slate-500">Charger, case, etc.</p>
                </div>
              </button>
            </div>
          </section>

          {/* Section 2: Basic Information */}
          <section className="bg-slate-50 rounded-xl p-3 space-y-2.5 border border-slate-200">
            <Label className="text-xs font-bold text-slate-700">2. Basic Information</Label>
            <div>
              <Label className="form-label">Product Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-9" placeholder="e.g. Samsung Galaxy A15" autoFocus />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="form-label">Brand</Label><Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="h-9" placeholder="Samsung" /></div>
              <div><Label className="form-label">Model</Label><Input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="h-9" placeholder="Galaxy A15" /></div>
            </div>
            {form.productType === 'MOBILE' && (
              <div className="grid grid-cols-3 gap-2">
                <div><Label className="form-label">Variant</Label><Input value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} className="h-9" placeholder="4GB/128GB" /></div>
                <div><Label className="form-label">RAM</Label><Input value={form.ram} onChange={(e) => setForm({ ...form, ram: e.target.value })} className="h-9" placeholder="4GB" /></div>
                <div><Label className="form-label">Storage</Label><Input value={form.storage} onChange={(e) => setForm({ ...form, storage: e.target.value })} className="h-9" placeholder="128GB" /></div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="form-label">Color</Label><Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-9" placeholder="Black" /></div>
              <div><Label className="form-label">SKU (Auto)</Label><Input value={form.sku} readOnly className="h-9 font-mono bg-slate-50" placeholder="Auto-generated on save" /></div>
            </div>
            {categories.length > 0 && (
              <div>
                <Label className="form-label">Category</Label>
                <Select value={form.categoryId || 'none'} onValueChange={(v) => setForm({ ...form, categoryId: v === 'none' ? '' : v })}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select category (optional)..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {categories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </section>

          {/* Section 3: Pricing */}
          <section className="bg-emerald-50/50 rounded-xl p-3 space-y-2.5 border border-emerald-200">
            <Label className="text-xs font-bold text-slate-700">3. Pricing</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="form-label">Default Buy Price ({getCurrencySymbol()})</Label>
                <Input type="number" value={form.purchasePrice || ''} onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) || 0 })} className="h-9" placeholder="0" />
                <p className="text-[9px] text-slate-500 mt-0.5">Cost when buying from supplier</p>
              </div>
              <div>
                <Label className="form-label">Default Sell Price ({getCurrencySymbol()})</Label>
                <Input type="number" value={form.retailPrice || ''} onChange={(e) => setForm({ ...form, retailPrice: Number(e.target.value) || 0 })} className="h-9" placeholder="0" />
                <p className="text-[9px] text-slate-500 mt-0.5">Price shown in POS</p>
              </div>
            </div>
            {form.purchasePrice > 0 && form.retailPrice > 0 && (
              <div className={`rounded-lg p-2.5 flex items-center justify-between text-sm border ${marginColor === 'emerald' ? 'bg-emerald-100 border-emerald-200' : marginColor === 'rose' ? 'bg-rose-100 border-rose-200' : 'bg-slate-100 border-slate-200'}`}>
                <div>
                  <p className={`text-[10px] font-semibold uppercase ${marginColor === 'emerald' ? 'text-emerald-700' : marginColor === 'rose' ? 'text-rose-700' : 'text-slate-600'}`}>Profit Margin</p>
                  <p className={`text-xs ${marginColor === 'emerald' ? 'text-emerald-700' : marginColor === 'rose' ? 'text-rose-700' : 'text-slate-700'}`}>{form.purchasePrice > 0 ? `${profitPct.toFixed(1)}% margin` : '—'}</p>
                </div>
                <p className={`text-base font-bold ${marginColor === 'emerald' ? 'text-emerald-700' : marginColor === 'rose' ? 'text-rose-700' : 'text-slate-700'}`}>{profit >= 0 ? '+' : ''}{formatCurrency(profit)}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="form-label">Wholesale Price (optional)</Label><Input type="number" value={form.wholesalePrice || ''} onChange={(e) => setForm({ ...form, wholesalePrice: Number(e.target.value) || 0 })} className="h-9" placeholder="0" /></div>
              <div><Label className="form-label">Min Price (optional)</Label><Input type="number" value={form.minPrice || ''} onChange={(e) => setForm({ ...form, minPrice: Number(e.target.value) || 0 })} className="h-9" placeholder="0" /></div>
            </div>
          </section>

          {/* Section 4: Inventory Settings */}
          <section className="bg-amber-50/50 rounded-xl p-3 space-y-2.5 border border-amber-200">
            <Label className="text-xs font-bold text-slate-700">4. Inventory Settings</Label>
            <div>
              <Label className="form-label">Low Stock Alert Threshold</Label>
              <Input type="number" value={form.minStock || ''} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) || 0 })} className="h-9" placeholder="5" />
              <p className="text-[9px] text-slate-500 mt-0.5">Alert when stock falls to this level</p>
            </div>
          </section>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || !form.name?.trim()} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
            {saving ? 'Saving...' : (product ? 'Save Changes' : 'Add Product')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
