'use client'

import { useState, useEffect } from 'react'
import { formatCurrency, formatDateTime } from '@/lib/helpers'
import { Wallet, Banknote, Plus, TrendingUp, TrendingDown, DollarSign, CreditCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

export default function CashBank() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/cash-accounts')
      const d = await res.json()
      setData(d)
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => {
    load()
    const refresh = () => load()
    window.addEventListener('erp:data-changed', refresh)
    return () => window.removeEventListener('erp:data-changed', refresh)
  }, [])

  const accounts = data?.accounts || []
  const totalBalance = data?.totalBalance || 0

  const accountTypeIcons: Record<string, any> = {
    CASH: Wallet,
    BANK: Banknote,
    JAZZCASH: CreditCard,
    EASYPAISA: CreditCard,
    CARD: CreditCard,
  }
  const accountTypeGradients: Record<string, string> = {
    CASH: 'from-emerald-500 to-teal-600',
    BANK: 'from-blue-500 to-cyan-600',
    JAZZCASH: 'from-purple-500 to-fuchsia-600',
    EASYPAISA: 'from-green-500 to-emerald-600',
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-sm">
            <Wallet className="w-4 h-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Cash & Bank</h1>
            <p className="text-xs text-slate-500">Manage all cash and bank accounts</p>
          </div>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-sm" size="sm">
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Account
        </Button>
      </div>

      {/* Total balance card */}
      <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-4 text-white shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs opacity-80 uppercase tracking-wider font-semibold">Total Balance</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(totalBalance)}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {/* Account cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {loading && <div className="col-span-3 text-center py-8 text-slate-500 text-sm">Loading...</div>}
        {!loading && accounts.map((a: any) => {
          const Icon = accountTypeIcons[a.accountType] || Wallet
          const gradient = accountTypeGradients[a.accountType] || 'from-slate-500 to-slate-700'
          return (
            <div key={a.id} className="bg-white rounded-xl border border-slate-200 p-3.5 hover:shadow-sm transition">
              <div className="flex items-center justify-between mb-2">
                <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm`}>
                  <Icon className="w-4 h-4 text-white" strokeWidth={2.2} />
                </div>
                <Badge variant="secondary" className="text-[9px] bg-slate-100 text-slate-600">{a.accountType}</Badge>
              </div>
              <p className="text-sm font-semibold text-slate-900 truncate">{a.name}</p>
              <p className="text-lg font-bold text-slate-900 mt-1">{formatCurrency(a.currentBalance)}</p>
              <p className="text-[10px] text-slate-400">Opening: {formatCurrency(a.openingBalance)}</p>

              {/* Recent transactions */}
              {a.transactions && a.transactions.length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                  {a.transactions.slice(0, 3).map((t: any) => (
                    <div key={t.id} className="flex items-center justify-between text-[10px]">
                      <div className="flex items-center gap-1 min-w-0">
                        {t.type === 'CREDIT' ? <TrendingUp className="w-3 h-3 text-emerald-600 shrink-0" /> : <TrendingDown className="w-3 h-3 text-rose-600 shrink-0" />}
                        <span className="text-slate-600 truncate">{t.description}</span>
                      </div>
                      <span className={`font-medium shrink-0 ml-2 ${t.type === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {t.type === 'CREDIT' ? '+' : '-'}{formatCurrency(t.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {showForm && <AccountForm onClose={() => setShowForm(false)} onSaved={load} />}
    </div>
  )
}

function AccountForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: '', accountType: 'CASH', openingBalance: 0 })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name) { toast.error('Name required'); return }
    setSaving(true)
    try {
      const res = await fetch('/api/cash-accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) { toast.error('Failed'); return }
      toast.success('Account added')
      onSaved(); onClose()
    } catch {} finally { setSaving(false) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center"><Wallet className="w-4 h-4 text-white" /></div>
            Add Account
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-2.5">
          <div><Label className="form-label">Account Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-9" placeholder="Cash, Bank - HBL..." /></div>
          <div>
            <Label className="form-label">Account Type</Label>
            <Select value={form.accountType} onValueChange={(v) => setForm({ ...form, accountType: v })}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">Cash</SelectItem>
                <SelectItem value="BANK">Bank</SelectItem>
                <SelectItem value="JAZZCASH">JazzCash</SelectItem>
                <SelectItem value="EASYPAISA">Easypaisa</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label className="form-label">Opening Balance</Label><Input type="number" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })} className="h-9" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">{saving ? 'Saving...' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
