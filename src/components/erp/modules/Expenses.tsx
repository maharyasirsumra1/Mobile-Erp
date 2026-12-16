'use client'

import { useState, useEffect } from 'react'
import { formatCurrency, getCurrencySymbol, formatDate, dateInputValue } from '@/lib/helpers'
import { Plus, Search, Receipt, Calendar, Wallet, DollarSign, TrendingDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#ec4899', '#84cc16']

export default function Expenses() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/expenses')
      const d = await res.json()
      setData(d)
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = (data?.expenses || []).filter((e: any) => {
    if (!search) return true
    return e.description?.toLowerCase().includes(search.toLowerCase()) || e.category?.name?.toLowerCase().includes(search.toLowerCase())
  })

  const todayExpenses = data?.summary?.today || 0
  const monthExpenses = data?.summary?.month || 0
  const yearExpenses = data?.summary?.year || 0
  const categoryBreakdown = data?.categoryBreakdown || []

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-sm">
            <Receipt className="w-4 h-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Expenses</h1>
            <p className="text-xs text-slate-500">Track business expenses by category</p>
          </div>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-sm" size="sm">
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Expense
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">Today</p><p className="stat-card-value text-rose-600">{formatCurrency(todayExpenses)}</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0 shadow-sm"><Calendar className="w-4 h-4 text-white" /></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">This Week</p><p className="stat-card-value text-rose-600">{formatCurrency(data?.summary?.week || 0)}</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shrink-0 shadow-sm"><Wallet className="w-4 h-4 text-white" /></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">This Month</p><p className="stat-card-value text-rose-600">{formatCurrency(monthExpenses)}</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0 shadow-sm"><TrendingDown className="w-4 h-4 text-white" /></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between gap-2">
            <div><p className="stat-card-label">This Year</p><p className="stat-card-value text-rose-600">{formatCurrency(yearExpenses)}</p></div>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shrink-0 shadow-sm"><DollarSign className="w-4 h-4 text-white" /></div>
          </div>
        </div>
      </div>

      {/* Chart + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Category breakdown pie */}
        <div className="section-card">
          <div className="section-card-header">
            <h3 className="section-card-title">By Category (Month)</h3>
          </div>
          <div className="p-3">
            {categoryBreakdown.filter((c: any) => c.value > 0).length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={categoryBreakdown.filter((c: any) => c.value > 0)}
                    layout="vertical"
                    margin={{ top: 5, right: 30, bottom: 5, left: 80 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v: number) => `${getCurrencySymbol()} ${(v / 1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} width={80} />
                    <Tooltip formatter={(v: number) => [formatCurrency(v), 'Amount']} contentStyle={{ borderRadius: '8px', fontSize: '11px', border: '1px solid #e2e8f0' }} cursor={{ fill: '#f1f5f9' }} />
                    <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                      {categoryBreakdown.filter((c: any) => c.value > 0).map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-3 bg-slate-50 rounded-lg p-2 flex items-center justify-between">
                  <span className="text-xs text-slate-600">Total Month Spend</span>
                  <span className="font-bold text-rose-600">{formatCurrency(categoryBreakdown.reduce((a: number, c: any) => a + c.value, 0))}</span>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <Receipt className="w-8 h-8 text-slate-200 mx-auto mb-1" />
                <p className="text-xs text-slate-500">No expenses this month</p>
                <p className="text-[10px] text-slate-400 mt-1">Click "Add Expense" to record one</p>
              </div>
            )}
          </div>
        </div>

        {/* Expenses table */}
        <div className="lg:col-span-2 section-card">
          <div className="section-card-header">
            <h3 className="section-card-title">Recent Expenses ({filtered.length})</h3>
          </div>
          <div className="p-2.5 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search expenses..." className="pl-9 h-9" />
            </div>
          </div>
          <div className="overflow-x-auto max-h-[280px] overflow-y-auto sidebar-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Method</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && <tr><td colSpan={5} className="text-center py-6 text-slate-400 text-xs">No expenses found</td></tr>}
                {filtered.map((e: any) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap text-slate-500">{formatDate(e.date)}</td>
                    <td><Badge variant="secondary" className="text-[9px] bg-slate-100 text-slate-600">{e.category?.name}</Badge></td>
                    <td className="text-slate-700 truncate max-w-[180px]">{e.description || '-'}</td>
                    <td className="text-[10px] text-slate-500">{e.paymentMethod}</td>
                    <td className="text-right font-bold text-rose-600 whitespace-nowrap">{formatCurrency(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showForm && <ExpenseForm onClose={() => setShowForm(false)} onSaved={load} />}
    </div>
  )
}

const CATEGORY_ICONS: Record<string, string> = {
  'Rent': '🏠', 'Electricity': '⚡', 'Internet': '🌐', 'Salary': '👥',
  'Delivery': '🚚', 'Marketing': '📢', 'Repair': '🔧', 'Transport': '🚗',
  'Food': '🍽️', 'Miscellaneous': '📦', 'Utilities': '💡', 'Tax': '📋',
  'Insurance': '🛡️', 'Office': '🏢', 'Supplies': '🛒',
}

function ExpenseForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [categories, setCategories] = useState<any[]>([])
  const [form, setForm] = useState({
    categoryId: '',
    amount: '',
    date: dateInputValue(),
    paymentMethod: 'CASH',
    accountType: 'CASH',
    description: '',
  })
  const [saving, setSaving] = useState(false)
  const [loadingCats, setLoadingCats] = useState(true)

  // Fetch categories fresh when form opens
  useEffect(() => {
    fetch('/api/expense-categories')
      .then(r => r.json())
      .then(d => {
        setCategories(d.categories || [])
        if (d.categories?.length > 0) {
          setForm(f => ({ ...f, categoryId: d.categories[0].id }))
        }
      })
      .catch(() => toast.error('Could not load categories'))
      .finally(() => setLoadingCats(false))
  }, [])

  const handleSave = async () => {
    if (!form.categoryId) { toast.error('Select a category'); return }
    if (!form.amount || Number(form.amount) <= 0) { toast.error('Enter a valid amount'); return }
    setSaving(true)
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      })
      if (!res.ok) { toast.error('Failed to save'); return }
      toast.success('Expense added successfully')
      window.dispatchEvent(new Event('erp:data-changed'))
      onSaved(); onClose()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  const selectedCat = categories.find(c => c.id === form.categoryId)

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-sm">
              <Receipt className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-base font-bold">Add Expense</p>
              <p className="text-xs text-slate-500 font-normal">Record a business expense</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Category selector — visual grid */}
          <div>
            <Label className="form-label mb-2 block">Select Category</Label>
            {loadingCats ? (
              <div className="flex items-center justify-center py-6">
                <div className="w-5 h-5 border-2 border-rose-200 border-t-rose-500 rounded-full animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 max-h-44 overflow-y-auto sidebar-scroll pr-1">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setForm({ ...form, categoryId: c.id })}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 text-center transition-all ${
                      form.categoryId === c.id
                        ? 'border-rose-500 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span className="text-xl leading-none">{CATEGORY_ICONS[c.name] || '📌'}</span>
                    <span className="text-[9px] font-medium leading-tight">{c.name}</span>
                  </button>
                ))}
              </div>
            )}
            {form.categoryId && (
              <p className="text-xs text-rose-600 font-medium mt-1.5">
                ✓ {selectedCat?.name} selected
              </p>
            )}
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="form-label">Amount ({getCurrencySymbol()})</Label>
              <Input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0"
                className="h-10 text-base font-semibold"
                autoFocus
              />
            </div>
            <div>
              <Label className="form-label">Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="h-10"
              />
            </div>
          </div>

          {/* Payment method */}
          <div>
            <Label className="form-label">Payment Method</Label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { value: 'CASH', label: 'Cash', icon: '💵' },
                { value: 'BANK', label: 'Bank', icon: '🏦' },
                { value: 'JAZZCASH', label: 'JazzCash', icon: '📱' },
                { value: 'EASYPAISA', label: 'Easypaisa', icon: '💳' },
              ].map(m => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setForm({ ...form, paymentMethod: m.value, accountType: m.value === 'BANK' ? 'BANK' : 'CASH' })}
                  className={`flex flex-col items-center gap-0.5 p-2 rounded-lg border-2 text-center transition-all ${
                    form.paymentMethod === m.value
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-base">{m.icon}</span>
                  <span className="text-[9px] font-medium">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <Label className="form-label">Description (Optional)</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What was this expense for?"
              rows={2}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={saving || !form.categoryId || !form.amount}
            className="flex-1 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white"
          >
            {saving ? (
              <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5" />Saving...</>
            ) : (
              <><Receipt className="w-3.5 h-3.5 mr-1.5" />Add Expense</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
