'use client'

import { useState, useEffect } from 'react'
import { formatCurrency, formatDate, dateInputValue } from '@/lib/helpers'
import { Plus, UserCog, Edit, Search, TrendingUp, DollarSign, ShoppingCart, Award } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { validateFields, isValidImei, IMEI_ERROR, digitsOnly } from '@/lib/validation'
import { motion } from 'framer-motion'

export default function Employees() {
  const [employees, setEmployees] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/employees')
      const data = await res.json()
      setEmployees(data.employees || [])
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = employees.filter((e) => {
    if (!search) return true
    return e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.phone?.toLowerCase().includes(search.toLowerCase()) ||
      e.jobRole?.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-sm">
            <UserCog className="w-4 h-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Employees</h1>
            <p className="text-xs text-slate-500">Staff, roles, sales performance & commissions</p>
          </div>
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-sm" size="sm">
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Employee
        </Button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg border border-slate-200 p-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employees..." className="pl-9 h-9" />
        </div>
      </div>

      {/* Employee cards with sales stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {loading && <div className="col-span-3 text-center py-8 text-slate-500 text-sm">Loading...</div>}
        {!loading && filtered.length === 0 && (
          <div className="col-span-3 bg-white rounded-lg border border-slate-200 p-8 text-center">
            <UserCog className="w-10 h-10 text-slate-200 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No employees found</p>
          </div>
        )}
        {!loading && filtered.map((e, idx) => (
          <motion.div
            key={e.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03 }}
            className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-sm transition"
          >
            {/* Employee header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                  {e.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{e.name}</p>
                  <p className="text-[11px] text-slate-500">{e.jobRole || 'Staff'}</p>
                </div>
              </div>
              <Badge variant={e.status === 'ACTIVE' ? 'default' : 'secondary'} className={`text-[9px] ${e.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : ''}`}>
                {e.status}
              </Badge>
            </div>

            {/* Contact info */}
            <div className="space-y-1 mb-3 text-xs text-slate-500">
              {e.phone && <p>📞 {e.phone}</p>}
              {e.cnic && <p>🆔 {e.cnic}</p>}
              <p>📅 Joined: {formatDate(e.joiningDate)}</p>
            </div>

            {/* Sales stats */}
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
              <div className="bg-emerald-50 rounded-lg p-2">
                <div className="flex items-center gap-1 mb-0.5">
                  <ShoppingCart className="w-3 h-3 text-emerald-600" />
                  <span className="text-[9px] font-semibold text-emerald-700 uppercase">Total Sales</span>
                </div>
                <p className="text-sm font-bold text-emerald-700">{formatCurrency(e.totalSalesAmount || 0)}</p>
                <p className="text-[9px] text-slate-500">{e.totalSalesCount || 0} sales</p>
              </div>
              <div className="bg-violet-50 rounded-lg p-2">
                <div className="flex items-center gap-1 mb-0.5">
                  <Award className="w-3 h-3 text-violet-600" />
                  <span className="text-[9px] font-semibold text-violet-700 uppercase">Commission</span>
                </div>
                <p className="text-sm font-bold text-violet-700">{formatCurrency(e.commissionEarned || 0)}</p>
                <p className="text-[9px] text-slate-500">{e.commissionRate}% rate</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-2">
                <div className="flex items-center gap-1 mb-0.5">
                  <TrendingUp className="w-3 h-3 text-blue-600" />
                  <span className="text-[9px] font-semibold text-blue-700 uppercase">This Month</span>
                </div>
                <p className="text-sm font-bold text-blue-700">{formatCurrency(e.monthSalesAmount || 0)}</p>
                <p className="text-[9px] text-slate-500">{e.monthSalesCount || 0} sales</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-2">
                <div className="flex items-center gap-1 mb-0.5">
                  <DollarSign className="w-3 h-3 text-amber-600" />
                  <span className="text-[9px] font-semibold text-amber-700 uppercase">Salary</span>
                </div>
                <p className="text-sm font-bold text-amber-700">{formatCurrency(e.salary)}</p>
                <p className="text-[9px] text-slate-500">Monthly</p>
              </div>
            </div>

            {/* Recent sales */}
            {e.sales && e.sales.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Recent Sales</p>
                <div className="space-y-1">
                  {e.sales.slice(0, 3).map((s: any) => (
                    <div key={s.id} className="flex items-center justify-between text-[10px]">
                      <span className="font-mono text-slate-600">{s.invoiceNumber}</span>
                      <span className="text-slate-500">{formatDate(s.date)}</span>
                      <span className="font-semibold text-emerald-700">{formatCurrency(s.totalAmount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {showForm && <EmployeeForm employee={editing} onClose={() => setShowForm(false)} onSaved={load} />}
    </div>
  )
}

function EmployeeForm({ employee, onClose, onSaved }: { employee: any; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: employee?.name || '',
    phone: employee?.phone || '',
    cnic: employee?.cnic || '',
    address: employee?.address || '',
    jobRole: employee?.jobRole || '',
    joiningDate: employee?.joiningDate ? dateInputValue(new Date(employee.joiningDate)) : dateInputValue(),
    salary: employee?.salary || 0,
    commissionRate: employee?.commissionRate || 0,
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name) { toast.error('Name required'); return }
    const invalid = validateFields(form, { phone: ['phone'], cnic: ['cnic'] }); if (invalid) { toast.error(invalid); return }
    setSaving(true)
    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, joiningDate: new Date(form.joiningDate) }),
      })
      if (!res.ok) { toast.error('Failed'); return }
      toast.success('Employee added')
      onSaved(); onClose()
    } catch {} finally { setSaving(false) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center">
              <UserCog className="w-4 h-4 text-white" />
            </div>
            Add Employee
          </DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Phone</Label><Input inputMode="numeric" maxLength={11} placeholder="03262630381" value={form.phone} onChange={(e) => setForm({ ...form, phone: digitsOnly(e.target.value).slice(0,11) })} /></div>
          <div><Label>CNIC</Label><Input inputMode="numeric" maxLength={13} placeholder="13-digit CNIC" value={form.cnic} onChange={(e) => setForm({ ...form, cnic: digitsOnly(e.target.value).slice(0,13) })} /></div>
          <div><Label>Job Role</Label><Input value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} placeholder="Salesman" /></div>
          <div><Label>Joining Date</Label><Input type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} /></div>
          <div><Label>Salary</Label><Input type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })} /></div>
          <div><Label>Commission %</Label><Input type="number" step="0.1" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: Number(e.target.value) })} /></div>
          <div className="col-span-2"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">{saving ? 'Saving...' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
