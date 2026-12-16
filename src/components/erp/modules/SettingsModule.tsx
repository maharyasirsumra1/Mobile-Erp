'use client'

import { useState, useEffect, type ChangeEvent } from 'react'
import { Settings as SettingsIcon, Save, Store, Users, Percent, Calendar, TrendingUp, Info, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import UserManagement from './UserManagement'
import { COUNTRY_CURRENCIES, setCurrencySymbol } from '@/lib/helpers'
import { validateFields } from '@/lib/validation'

export default function SettingsModule({ onSaved, user }: { onSaved: () => void; user?: { id: string; role: string } }) {
  const [form, setForm] = useState<any>(null)
  const [saving, setSaving] = useState(false)

  const handleLogoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo must be smaller than 2 MB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setForm((current: any) => ({ ...current, logo: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => setForm(d.profile || {}))
  }, [])

  const handleSave = async () => {
    const invalid = validateFields(form, { phone: ['phone', 'whatsapp'] })
    if (invalid) { toast.error(invalid); return }
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) { toast.error('Failed'); return }
      setCurrencySymbol(form.currencySymbol)
      toast.success('Settings saved')
      onSaved()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  if (!form) return <div className="text-center py-12 text-slate-500">Loading settings...</div>

  const canManageUsers = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN'

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Settings</h1>
          <p className="text-xs text-slate-500">Configure your shop and system preferences</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25">
          <Save className="w-4 h-4 mr-1" /> {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>

      <Tabs defaultValue="business">
        <TabsList className={`grid w-full ${canManageUsers ? 'grid-cols-2 md:grid-cols-6' : 'grid-cols-2 md:grid-cols-5'}`}>
          <TabsTrigger value="business" className="text-xs">Business</TabsTrigger>
          <TabsTrigger value="taxes" className="text-xs">Taxes & Fees</TabsTrigger>
          <TabsTrigger value="installments" className="text-xs">Installments</TabsTrigger>
          <TabsTrigger value="invoices" className="text-xs">Invoices</TabsTrigger>
          <TabsTrigger value="system" className="text-xs">System</TabsTrigger>
          {canManageUsers && <TabsTrigger value="users" className="text-xs">Users</TabsTrigger>}
        </TabsList>

        <TabsContent value="business" className="mt-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <Store className="w-5 h-5 text-emerald-600" />
              <h3 className="font-semibold">Business Profile</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><Label>Shop Name</Label><Input value={form.shopName || ''} onChange={(e) => setForm({ ...form, shopName: e.target.value })} /></div>
              <div><Label>Owner Name</Label><Input value={form.ownerName || ''} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></div>
              <div><Label>Phone</Label><Input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><Label>WhatsApp</Label><Input value={form.whatsapp || ''} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></div>
              <div><Label>Email</Label><Input value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="md:col-span-2"><Label>Country / Currency (applies everywhere)</Label>
                <Select value={form.currency || 'PKR'} onValueChange={(v) => { const c = COUNTRY_CURRENCIES.find((x) => x.currency === v); if (c) { setForm({ ...form, currency: c.currency, currencySymbol: c.symbol }); setCurrencySymbol(c.symbol) } }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{COUNTRY_CURRENCIES.map((c) => <SelectItem key={c.currency} value={c.currency}>{c.country} — {c.currency} ({c.symbol})</SelectItem>)}</SelectContent>
                </Select>
                <p className="text-[10px] text-slate-500 mt-1">Symbol {form.currencySymbol || 'Rs.'} will show on dashboard, POS, reports, invoice and contract. Save changes to apply for everyone.</p>
              </div>
              <div className="md:col-span-2">
                <Label>Shop Logo</Label>
                <div className="flex items-center gap-3 mt-1.5">
                  <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                    <img src={form.logo || '/logo.png'} alt="Shop logo preview" className="w-full h-full object-contain" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Upload logo
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleLogoUpload} />
                    </label>
                    {form.logo && (
                      <button type="button" onClick={() => setForm({ ...form, logo: '' })} className="ml-2 inline-flex items-center gap-1 text-xs text-rose-600 hover:underline">
                        <X className="w-3 h-3" /> Remove
                      </button>
                    )}
                    <Input value={form.logo || ''} onChange={(e) => setForm({ ...form, logo: e.target.value })} placeholder="Or paste a logo URL" />
                    <p className="text-[10px] text-slate-500">PNG, JPG, WEBP or SVG up to 2 MB. Save changes to apply it everywhere.</p>
                  </div>
                </div>
              </div>
              <div className="md:col-span-2"><Label>Address</Label><Textarea value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} /></div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="taxes" className="mt-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-semibold">Tax Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>Tax Type</Label>
                <Select value={form.taxType || 'PERCENTAGE'} onValueChange={(v) => setForm({ ...form, taxType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                    <SelectItem value="FIXED">Fixed Amount</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tax Rate / Amount</Label>
                <Input type="number" value={form.taxRate || 0} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="installments" className="mt-4 space-y-4">
          {/* Late Fee Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-rose-500" />
              <h3 className="font-semibold">Late Fee Configuration</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Late Fee Type</Label>
                <Select value={form.lateFeeType || 'FIXED'} onValueChange={(v) => setForm({ ...form, lateFeeType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FIXED">Fixed Amount</SelectItem>
                    <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                    <SelectItem value="NONE">No Late Fee</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Late Fee Value</Label>
                <Input type="number" value={form.lateFeeValue || 0} onChange={(e) => setForm({ ...form, lateFeeValue: Number(e.target.value) })} />
              </div>
              <div>
                <Label className="text-xs">Grace Period (days)</Label>
                <Input type="number" value={form.lateFeeGraceDays || 0} onChange={(e) => setForm({ ...form, lateFeeGraceDays: Number(e.target.value) })} />
              </div>
            </div>
          </div>

          {/* Markup by Term Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Percent className="w-5 h-5 text-violet-600" />
              <h3 className="font-semibold">Installment Markup by Term</h3>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-0.5">How markup works</p>
                <p>Set a markup % for each installment term. When selling on installments, the system auto-applies the matching tier based on the number of installments.</p>
              </div>
            </div>

            {/* Default markup (fallback) */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center shrink-0">
                <Percent className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <Label className="text-xs font-semibold">Default Markup (fallback) %</Label>
                <p className="text-[11px] text-slate-500">Used when no specific term matches</p>
              </div>
              <Input
                type="number"
                step="0.1"
                value={form.installmentMarkup || 0}
                onChange={(e) => setForm({ ...form, installmentMarkup: Number(e.target.value) })}
                className="w-24 h-9 text-right font-semibold"
              />
            </div>

            {/* Markup tiers grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <MarkupTierCard months={3} value={form.markup3Months} onChange={(v) => setForm({ ...form, markup3Months: v })} accent="from-emerald-500 to-teal-600" />
              <MarkupTierCard months={6} value={form.markup6Months} onChange={(v) => setForm({ ...form, markup6Months: v })} accent="from-cyan-500 to-blue-600" />
              <MarkupTierCard months={9} value={form.markup9Months} onChange={(v) => setForm({ ...form, markup9Months: v })} accent="from-blue-500 to-indigo-600" />
              <MarkupTierCard months={12} value={form.markup12Months} onChange={(v) => setForm({ ...form, markup12Months: v })} accent="from-violet-500 to-purple-600" />
              <MarkupTierCard months={18} value={form.markup18Months} onChange={(v) => setForm({ ...form, markup18Months: v })} accent="from-fuchsia-500 to-pink-600" />
              <MarkupTierCard months={24} value={form.markup24Months} onChange={(v) => setForm({ ...form, markup24Months: v })} accent="from-rose-500 to-orange-600" />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="invoices" className="mt-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-semibold">Invoice Numbering</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><Label>Sale Prefix</Label><Input value={form.invoicePrefixSale || 'SALE-'} onChange={(e) => setForm({ ...form, invoicePrefixSale: e.target.value })} /></div>
              <div><Label>Purchase Prefix</Label><Input value={form.invoicePrefixPurchase || 'PUR-'} onChange={(e) => setForm({ ...form, invoicePrefixPurchase: e.target.value })} /></div>
              <div><Label>Installment Prefix</Label><Input value={form.invoicePrefixInstallment || 'INS-'} onChange={(e) => setForm({ ...form, invoicePrefixInstallment: e.target.value })} /></div>
              <div><Label>Receipt Prefix</Label><Input value={form.invoicePrefixReceipt || 'REC-'} onChange={(e) => setForm({ ...form, invoicePrefixReceipt: e.target.value })} /></div>
              <div><Label>Return Prefix</Label><Input value={form.invoicePrefixReturn || 'RET-'} onChange={(e) => setForm({ ...form, invoicePrefixReturn: e.target.value })} /></div>
            </div>
            <div>
              <Label>Receipt Footer Message</Label>
              <Textarea value={form.receiptFooter || ''} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} rows={2} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="system" className="mt-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-semibold">System Preferences</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>Default Payment Method</Label>
                <Select value={form.defaultPaymentMethod || 'CASH'} onValueChange={(v) => setForm({ ...form, defaultPaymentMethod: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="BANK">Bank</SelectItem>
                    <SelectItem value="JAZZCASH">JazzCash</SelectItem>
                    <SelectItem value="EASYPAISA">Easypaisa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Low Stock Alert Threshold</Label>
                <Input type="number" value={form.lowStockLimit || 5} onChange={(e) => setForm({ ...form, lowStockLimit: Number(e.target.value) })} />
              </div>
            </div>
          </div>
        </TabsContent>

        {canManageUsers && user && (
          <TabsContent value="users" className="mt-4">
            <UserManagement currentUserId={user.id} />
          </TabsContent>
        )}
      </Tabs>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25">
          <Save className="w-4 h-4 mr-1" /> {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </div>
  )
}

// ============== Markup Tier Card ==============
function MarkupTierCard({ months, value, onChange, accent }: { months: number; value: number; onChange: (v: number) => void; accent: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 hover:border-slate-300 transition group">
      <div className={`h-1 bg-gradient-to-r ${accent}`} />
      <div className="p-3 space-y-2 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-bold text-slate-900">{months} Months</span>
          </div>
          <div className={`px-1.5 py-0.5 rounded-full bg-gradient-to-r ${accent} text-white text-[9px] font-bold`}>
            {months}M
          </div>
        </div>
        <div>
          <Label className="text-[10px] text-slate-500">Markup %</Label>
          <div className="relative mt-0.5">
            <Input
              type="number"
              step="0.1"
              value={value || 0}
              onChange={(e) => onChange(Number(e.target.value) || 0)}
              className="h-9 text-right font-bold text-sm pr-7"
              placeholder="0"
            />
            <Percent className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  )
}
