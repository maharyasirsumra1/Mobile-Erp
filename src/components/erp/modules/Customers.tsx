'use client'

import { useState, useEffect } from 'react'
import { useFetch } from '../ui/helpers'
import { formatCurrency, formatDate } from '@/lib/helpers'
import { Search, Plus, User, Eye, Edit, Trash2, Phone, MapPin, CreditCard, UserCircle, Users, DollarSign } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { validateFields, isValidImei, IMEI_ERROR, digitsOnly } from '@/lib/validation'

const TYPE_COLORS: Record<string, string> = {
  REGULAR: 'bg-blue-100 text-blue-700',
  INSTALLMENT: 'bg-violet-100 text-violet-700',
  WHOLESALE: 'bg-amber-100 text-amber-700',
  VIP: 'bg-emerald-100 text-emerald-700',
}

export default function Customers() {
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<any>(null)
  const [viewing, setViewing] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const { data, loading, refetch } = useFetch<any>(`/api/customers?search=${encodeURIComponent(search)}`, [search])

  const totalOutstanding = data?.customers?.reduce((a: number, c: any) => a + (c.outstandingBalance || 0), 0) || 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center ">
            <Users className="w-4 h-4 text-white" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Customers</h1>
            <p className="text-xs text-slate-500">Manage customer profiles and ledgers</p>
          </div>
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25">
          <Plus className="w-4 h-4 mr-1" /> Add Customer
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Customers</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-sm">
              <Users className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-lg font-bold text-slate-900">{data?.customers?.length || 0}</p>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Outstanding</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-sm">
              <CreditCard className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-xl font-bold text-rose-600">{formatCurrency(totalOutstanding)}</p>
        </div>
        <div className="stat-card col-span-2 md:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Installment Customers</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-sm">
              <UserCircle className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-xl font-bold text-violet-700">{data?.customers?.filter((c: any) => c.customerType === 'INSTALLMENT').length || 0}</p>
        </div>
      </div>

      <div className="section-card p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, phone, CNIC..." className="pl-9" />
        </div>
      </div>

      <div className="section-card overflow-hidden">
        <ScrollArea className="h-[calc(100vh-25rem)] min-h-72 max-h-[38rem]">
          <div className="overflow-x-auto">
            <table className="data-table min-w-[44rem]">
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className="text-left p-3 font-medium text-slate-600">Name</th>
                  <th className="text-left p-3 font-medium text-slate-600">Phone</th>
                  <th className="text-left p-3 font-medium text-slate-600">CNIC</th>
                  <th className="text-left p-3 font-medium text-slate-600">Type</th>
                  <th className="text-right p-3 font-medium text-slate-600">Sales</th>
                  <th className="text-right p-3 font-medium text-slate-600">Outstanding</th>
                  <th className="text-center p-3 font-medium text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={7} className="text-center py-8 text-slate-500">Loading...</td></tr>}
                {!loading && data?.customers?.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-12">
                    <Users className="w-12 h-12 text-slate-200 mx-auto mb-2" />
                    <p className="text-sm text-slate-500">No customers found</p>
                  </td></tr>
                )}
                {!loading && data?.customers?.map((c: any) => (
                  <tr key={c.id}>
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{c.name}</p>
                          {c.fatherName && <p className="text-xs text-slate-500">S/o {c.fatherName}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">{c.phone || '-'}</td>
                    <td className="p-3 font-mono text-xs text-slate-500">{c.cnic || '-'}</td>
                    <td className="p-3">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[c.customerType] || 'bg-slate-100 text-slate-700'}`}>
                        {c.customerType}
                      </span>
                    </td>
                    <td className="p-3 text-right font-medium">{c._count?.sales || 0}</td>
                    <td className="p-3 text-right font-bold text-rose-600">{c.outstandingBalance > 0 ? formatCurrency(c.outstandingBalance) : '-'}</td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setViewing(c)}><Eye className="w-4 h-4 text-slate-600" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => { setEditing(c); setShowForm(true) }}><Edit className="w-4 h-4 text-slate-600" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </div>

      {showForm && <CustomerForm customer={editing} onClose={() => setShowForm(false)} onSaved={refetch} />}
      {viewing && <CustomerDetail customer={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}

function CustomerForm({ customer, onClose, onSaved }: { customer: any; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: customer?.name || '',
    fatherName: customer?.fatherName || '',
    cnic: customer?.cnic || '',
    phone: customer?.phone || '',
    alternatePhone: customer?.alternatePhone || '',
    whatsapp: customer?.whatsapp || '',
    email: customer?.email || '',
    address: customer?.address || '',
    customerType: customer?.customerType || 'REGULAR',
    openingBalance: customer?.openingBalance || 0,
    notes: customer?.notes || '',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name) { toast.error('Name is required'); return }
    const invalid = validateFields(form, { phone: ['phone','alternatePhone','whatsapp'], cnic: ['cnic'] }); if (invalid) { toast.error(invalid); return }
    setSaving(true)
    try {
      const url = customer ? `/api/customers/${customer.id}` : '/api/customers'
      const method = customer ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) { const d = await res.json(); toast.error(d.error || 'Failed'); return }
      toast.success(customer ? 'Customer updated' : 'Customer added')
      onSaved(); onClose()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCircle className="w-5 h-5 text-cyan-600" />
            {customer ? 'Edit Customer' : 'Add New Customer'}
          </DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Father/Guardian Name</Label><Input value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} /></div>
          <div><Label>CNIC</Label><Input inputMode="numeric" maxLength={13} placeholder="13-digit CNIC" value={form.cnic} onChange={(e) => setForm({ ...form, cnic: digitsOnly(e.target.value).slice(0,13) })} /></div>
          <div><Label>Phone</Label><Input inputMode="numeric" maxLength={11} placeholder="03262630381" value={form.phone} onChange={(e) => setForm({ ...form, phone: digitsOnly(e.target.value).slice(0,11) })} /></div>
          <div><Label>Alternate Phone</Label><Input inputMode="numeric" maxLength={11} placeholder="03262630381" value={form.alternatePhone} onChange={(e) => setForm({ ...form, alternatePhone: digitsOnly(e.target.value).slice(0,11) })} /></div>
          <div><Label>WhatsApp</Label><Input inputMode="numeric" maxLength={11} placeholder="03262630381" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: digitsOnly(e.target.value).slice(0,11) })} /></div>
          <div><Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div>
            <Label>Customer Type</Label>
            <Select value={form.customerType} onValueChange={(v) => setForm({ ...form, customerType: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="REGULAR">Regular</SelectItem>
                <SelectItem value="INSTALLMENT">Installment</SelectItem>
                <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                <SelectItem value="VIP">VIP</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {!customer && (
            <div><Label>Opening Balance</Label><Input type="number" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })} /></div>
          )}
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

function CustomerDetail({ customer, onClose }: { customer: any; onClose: () => void }) {
  const [detail, setDetail] = useState<any>(null)
  useEffect(() => {
    fetch(`/api/customers/${customer.id}`).then(r => r.json()).then(d => setDetail(d.customer))
  }, [customer.id])

  const totalPurchases = detail?.sales?.reduce((a: number, s: any) => a + s.totalAmount, 0) || 0
  const totalPayments = detail?.payments?.reduce((a: number, p: any) => a + p.amount, 0) || 0
  const activeInstallments = detail?.installmentContracts?.filter((c: any) => c.status === 'ACTIVE').length || 0

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              {customer.name.charAt(0).toUpperCase()}
            </div>
            {customer.name} - Customer Ledger
          </DialogTitle>
        </DialogHeader>
        {!detail ? <div className="py-8 text-center text-sm text-slate-500">Loading...</div> : (
          <div className="space-y-3">
            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              <StatMini label="Total Purchases" value={formatCurrency(totalPurchases)} gradient="from-blue-500 to-cyan-600" />
              <StatMini label="Total Paid" value={formatCurrency(totalPayments)} gradient="from-emerald-500 to-teal-600" />
              <StatMini label="Outstanding" value={formatCurrency(detail.outstandingBalance)} gradient="from-rose-500 to-pink-600" />
            </div>

            <Tabs defaultValue="overview">
              <TabsList className="grid grid-cols-4 w-full">
                <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
                <TabsTrigger value="sales" className="text-xs">Sales ({detail.sales?.length || 0})</TabsTrigger>
                <TabsTrigger value="installments" className="text-xs">Installments ({detail.installmentContracts?.length || 0})</TabsTrigger>
                <TabsTrigger value="payments" className="text-xs">Payments ({detail.payments?.length || 0})</TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="space-y-3 mt-3">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <Field label="Phone" value={detail.phone} icon={Phone} />
                  <Field label="CNIC" value={detail.cnic} icon={User} />
                  <Field label="Type" value={detail.customerType} icon={UserCircle} />
                  <Field label="Address" value={detail.address} icon={MapPin} />
                  <Field label="Active Installments" value={String(activeInstallments)} icon={CreditCard} />
                  <Field label="Customer Since" value={formatDate(detail.createdAt)} />
                </div>
              </TabsContent>
              <TabsContent value="sales" className="mt-3">
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {detail.sales?.map((s: any) => (
                    <div key={s.id} className="p-3 rounded-xl border border-slate-200 text-sm bg-slate-50/30">
                      <div className="flex justify-between mb-1">
                        <span className="font-mono text-xs font-semibold">{s.invoiceNumber}</span>
                        <span className="font-bold">{formatCurrency(s.totalAmount)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>{formatDate(s.date)}</span>
                        <Badge variant={s.saleType === 'CASH' ? 'default' : 'secondary'} className="text-[10px]">{s.saleType}</Badge>
                      </div>
                    </div>
                  ))}
                  {detail.sales?.length === 0 && <p className="text-center py-4 text-sm text-slate-500">No sales records</p>}
                </div>
              </TabsContent>
              <TabsContent value="installments" className="mt-3">
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {detail.installmentContracts?.map((c: any) => {
                    const progressPct = c.totalAmount > 0 ? ((c.totalAmount - c.remainingAmount) / c.totalAmount) * 100 : 0
                    return (
                      <div key={c.id} className="p-3 rounded-xl border border-slate-200 text-sm bg-slate-50/30">
                        <div className="flex justify-between mb-1">
                          <span className="font-mono text-xs font-semibold">{c.contractNumber}</span>
                          <Badge variant={c.status === 'ACTIVE' ? 'default' : 'secondary'} className="text-[10px]">{c.status}</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                          <span>Total: {formatCurrency(c.totalAmount)}</span>
                          <span>Remaining: {formatCurrency(c.remainingAmount)}</span>
                          <span>{c.frequency} - {c.numberOfInstallments}</span>
                          <span>Per: {formatCurrency(c.installmentAmount)}</span>
                        </div>
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-violet-500 to-purple-600" style={{ width: `${progressPct}%` }} />
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1">{progressPct.toFixed(0)}% completed</p>
                      </div>
                    )
                  })}
                  {detail.installmentContracts?.length === 0 && <p className="text-center py-4 text-sm text-slate-500">No installment contracts</p>}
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
                  {detail.payments?.length === 0 && <p className="text-center py-4 text-sm text-slate-500">No payments recorded</p>}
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
