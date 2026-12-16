'use client'

import { useState, useEffect } from 'react'
import { useFetch } from '../ui/helpers'
import { formatCurrency, formatDate } from '@/lib/helpers'
import { Search, Plus, Truck, Eye, Edit, Users, Phone, MapPin, CreditCard, DollarSign } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { validateFields, isValidImei, IMEI_ERROR, digitsOnly } from '@/lib/validation'

export default function Suppliers() {
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<any>(null)
  const [viewing, setViewing] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const { data, loading, refetch } = useFetch<any>(`/api/suppliers?search=${encodeURIComponent(search)}`, [search])

  const totalPurchases = data?.suppliers?.reduce((a: number, s: any) => a + (s.totalPurchases || 0), 0) || 0
  const totalOutstanding = data?.suppliers?.reduce((a: number, s: any) => a + (s.outstandingBalance || 0), 0) || 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center ">
            <Truck className="w-4 h-4 text-white" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Suppliers</h1>
            <p className="text-xs text-slate-500">Manage supplier profiles and ledgers</p>
          </div>
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25">
          <Plus className="w-4 h-4 mr-1" /> Add Supplier
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Suppliers</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center shadow-sm">
              <Truck className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-lg font-bold text-slate-900">{data?.suppliers?.length || 0}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Purchases</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-sm">
              <CreditCard className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-xl font-bold text-blue-700">{formatCurrency(totalPurchases)}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Outstanding Payable</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-sm">
              <CreditCard className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-xl font-bold text-rose-600">{formatCurrency(totalOutstanding)}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search suppliers..." className="pl-9" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <ScrollArea className="h-[calc(100vh-460px)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b sticky top-0">
                <tr>
                  <th className="text-left p-3 font-medium text-slate-600">Name</th>
                  <th className="text-left p-3 font-medium text-slate-600">Phone</th>
                  <th className="text-left p-3 font-medium text-slate-600">CNIC</th>
                  <th className="text-right p-3 font-medium text-slate-600">Purchases</th>
                  <th className="text-right p-3 font-medium text-slate-600">Total Paid</th>
                  <th className="text-right p-3 font-medium text-slate-600">Outstanding</th>
                  <th className="text-center p-3 font-medium text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={7} className="text-center py-8 text-slate-500">Loading...</td></tr>}
                {!loading && data?.suppliers?.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-12">
                    <Truck className="w-12 h-12 text-slate-200 mx-auto mb-2" />
                    <p className="text-sm text-slate-500">No suppliers found</p>
                  </td></tr>
                )}
                {!loading && data?.suppliers?.map((s: any) => (
                  <tr key={s.id} className="border-b hover:bg-slate-50 transition">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{s.name}</p>
                          {s.companyName && <p className="text-xs text-slate-500">{s.companyName}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">{s.phone || '-'}</td>
                    <td className="p-3 font-mono text-xs text-slate-500">{s.cnic || '-'}</td>
                    <td className="p-3 text-right font-medium">{formatCurrency(s.totalPurchases)}</td>
                    <td className="p-3 text-right text-emerald-600 font-medium">{formatCurrency(s.totalPaid)}</td>
                    <td className="p-3 text-right font-bold text-rose-600">{s.outstandingBalance > 0 ? formatCurrency(s.outstandingBalance) : '-'}</td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setViewing(s)}><Eye className="w-4 h-4 text-slate-600" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => { setEditing(s); setShowForm(true) }}><Edit className="w-4 h-4 text-slate-600" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </div>

      {showForm && <SupplierForm supplier={editing} onClose={() => setShowForm(false)} onSaved={refetch} />}
      {viewing && <SupplierDetail supplier={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}

function SupplierForm({ supplier, onClose, onSaved }: { supplier: any; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: supplier?.name || '',
    companyName: supplier?.companyName || '',
    phone: supplier?.phone || '',
    whatsapp: supplier?.whatsapp || '',
    email: supplier?.email || '',
    address: supplier?.address || '',
    cnic: supplier?.cnic || '',
    openingBalance: supplier?.openingBalance || 0,
    notes: supplier?.notes || '',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name) { toast.error('Name is required'); return }
    const invalid = validateFields(form, { phone: ['phone','whatsapp'], cnic: ['cnic'] }); if (invalid) { toast.error(invalid); return }
    setSaving(true)
    try {
      const url = supplier ? `/api/suppliers/${supplier.id}` : '/api/suppliers'
      const method = supplier ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) { const d = await res.json(); toast.error(d.error || 'Failed'); return }
      toast.success(supplier ? 'Supplier updated' : 'Supplier added')
      onSaved(); onClose()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-600" />
            {supplier ? 'Edit Supplier' : 'Add New Supplier'}
          </DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Company Name</Label><Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></div>
          <div><Label>Phone</Label><Input inputMode="numeric" maxLength={11} placeholder="03262630381" value={form.phone} onChange={(e) => setForm({ ...form, phone: digitsOnly(e.target.value).slice(0,11) })} /></div>
          <div><Label>WhatsApp</Label><Input inputMode="numeric" maxLength={11} placeholder="03262630381" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: digitsOnly(e.target.value).slice(0,11) })} /></div>
          <div><Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>CNIC</Label><Input inputMode="numeric" maxLength={13} placeholder="13-digit CNIC" value={form.cnic} onChange={(e) => setForm({ ...form, cnic: digitsOnly(e.target.value).slice(0,13) })} /></div>
          {!supplier && <div><Label>Opening Balance</Label><Input type="number" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })} /></div>}
          <div className="sm:col-span-2"><Label>Address</Label><Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} /></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">{saving ? 'Saving...' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SupplierDetail({ supplier, onClose }: { supplier: any; onClose: () => void }) {
  const [detail, setDetail] = useState<any>(null)
  useEffect(() => {
    fetch(`/api/suppliers/${supplier.id}`).then(r => r.json()).then(d => setDetail(d.supplier))
  }, [supplier.id])

  const totalPurchases = detail?.purchases?.reduce((a: number, p: any) => a + p.totalCost, 0) || 0
  const totalPaid = detail?.payments?.reduce((a: number, p: any) => a + p.amount, 0) || 0

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              {supplier.name.charAt(0).toUpperCase()}
            </div>
            {supplier.name} - Supplier Ledger
          </DialogTitle>
        </DialogHeader>
        {!detail ? <div className="py-8 text-center text-sm text-slate-500">Loading...</div> : (
          <div className="space-y-3">
            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              <StatMini label="Total Purchases" value={formatCurrency(totalPurchases)} gradient="from-blue-500 to-cyan-600" />
              <StatMini label="Total Paid" value={formatCurrency(totalPaid)} gradient="from-emerald-500 to-teal-600" />
              <StatMini label="Outstanding" value={formatCurrency(detail.outstandingBalance)} gradient="from-rose-500 to-pink-600" />
            </div>

            <Tabs defaultValue="overview">
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
                <TabsTrigger value="purchases" className="text-xs">Purchases ({detail.purchases?.length || 0})</TabsTrigger>
                <TabsTrigger value="payments" className="text-xs">Payments ({detail.payments?.length || 0})</TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="space-y-3 mt-3">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <Field label="Phone" value={detail.phone} icon={Phone} />
                  <Field label="CNIC" value={detail.cnic} icon={Users} />
                  <Field label="Address" value={detail.address} icon={MapPin} />
                  <Field label="Company" value={detail.companyName || '-'} icon={Truck} />
                  <Field label="WhatsApp" value={detail.whatsapp || '-'} icon={Phone} />
                  <Field label="Email" value={detail.email || '-'} />
                </div>
              </TabsContent>
              <TabsContent value="purchases" className="mt-3">
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {detail.purchases?.map((p: any) => (
                    <div key={p.id} className="p-3 rounded-xl border border-slate-200 text-sm bg-slate-50/30">
                      <div className="flex justify-between mb-1">
                        <span className="font-mono text-xs font-semibold">{p.invoiceNumber}</span>
                        <span className="font-bold">{formatCurrency(p.totalCost)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>{formatDate(p.date)}</span>
                        <span>Paid: {formatCurrency(p.paidAmount)} | Due: {formatCurrency(p.remainingBalance)}</span>
                      </div>
                    </div>
                  ))}
                  {detail.purchases?.length === 0 && <p className="text-center py-4 text-sm text-slate-500">No purchases</p>}
                </div>
              </TabsContent>
              <TabsContent value="payments" className="mt-3">
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {detail.payments?.map((p: any) => (
                    <div key={p.id} className="p-3 rounded-xl border border-slate-200 text-sm flex justify-between bg-emerald-50/30">
                      <div>
                        <p className="font-bold text-emerald-600">{formatCurrency(p.amount)}</p>
                        <p className="text-xs text-slate-500">{formatDate(p.date)} - {p.paymentMethod}</p>
                      </div>
                      <Badge variant="secondary" className="text-[10px]">{p.reference || '-'}</Badge>
                    </div>
                  ))}
                  {detail.payments?.length === 0 && <p className="text-center py-4 text-sm text-slate-500">No payments</p>}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function StatMini({ label, value, gradient }: { label: string; value: string; gradient: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm mb-2`}>
        <DollarSign className="w-4 h-4 text-white" strokeWidth={2.3} />
      </div>
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
      <p className="text-base font-bold text-slate-900 truncate">{value}</p>
    </div>
  )
}

function Field({ label, value, icon: Icon }: { label: string; value: string; icon?: any }) {
  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
      <p className="text-xs text-slate-500 flex items-center gap-1 mb-1">
        {Icon && <Icon className="w-3 h-3" />} {label}
      </p>
      <p className="text-sm font-semibold text-slate-900">{value || '-'}</p>
    </div>
  )
}
