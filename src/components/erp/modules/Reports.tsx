'use client'

import { useState, useEffect } from 'react'
import { formatCurrency, formatDate } from '@/lib/helpers'
import { FileBarChart, Download, TrendingUp, TrendingDown, DollarSign, ShoppingCart, Truck, Receipt, Boxes, CreditCard, Users, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1']

export default function Reports() {
  const [type, setType] = useState('profit-loss')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ type })
      if (startDate) params.set('startDate', startDate)
      if (endDate) params.set('endDate', endDate)
      const res = await fetch(`/api/reports?${params}`)
      const d = await res.json()
      setData(d)
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() }, [type, startDate, endDate])

  const reportTypes = [
    { value: 'profit-loss', label: 'Profit & Loss', icon: DollarSign, gradient: 'from-emerald-500 to-teal-600' },
    { value: 'sales', label: 'Sales Report', icon: ShoppingCart, gradient: 'from-violet-500 to-purple-600' },
    { value: 'purchases', label: 'Purchases Report', icon: Truck, gradient: 'from-rose-500 to-pink-600' },
    { value: 'stock', label: 'Stock Report', icon: Boxes, gradient: 'from-blue-500 to-cyan-600' },
    { value: 'installments', label: 'Installments', icon: CreditCard, gradient: 'from-purple-500 to-fuchsia-600' },
    { value: 'expenses', label: 'Expenses', icon: Receipt, gradient: 'from-red-500 to-rose-600' },
    { value: 'customers', label: 'Customers', icon: Users, gradient: 'from-cyan-500 to-blue-600' },
    { value: 'suppliers', label: 'Suppliers', icon: Truck, gradient: 'from-amber-500 to-yellow-600' },
    { value: 'daily-closing', label: 'Daily Closing', icon: DollarSign, gradient: 'from-green-500 to-emerald-600' },
  ]

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center ">
          <FileBarChart className="w-4 h-4 text-white" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Reports</h1>
          <p className="text-xs text-slate-500">Generate and view business reports</p>
        </div>
      </div>

      {/* Report type cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {reportTypes.map((r) => {
          const Icon = r.icon
          const active = type === r.value
          return (
            <button
              key={r.value}
              onClick={() => setType(r.value)}
              className={`group p-4 rounded-2xl border transition-all text-left ${
                active
                  ? 'border-transparent bg-white shadow-md ring-2 ring-emerald-500/20'
                  : 'border-slate-200 bg-white hover:shadow-sm hover:border-slate-300'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${r.gradient} flex items-center justify-center shadow-sm mb-2 ${active ? '' : 'group-hover:scale-105 transition-transform'}`}>
                <Icon className="w-4 h-4 text-white" strokeWidth={2} />
              </div>
              <p className={`text-xs font-semibold ${active ? 'text-slate-900' : 'text-slate-700'}`}>{r.label}</p>
            </button>
          )
        })}
      </div>

      {/* Date filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>Start Date</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <Label>End Date</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button variant="outline" onClick={() => { setStartDate(''); setEndDate('') }} className="w-full">
              Clear Dates
            </Button>
          </div>
        </div>
      </div>

      <div className="overflow-y-auto sidebar-scroll" style={{ maxHeight: 'calc(100vh - 380px)' }}>
        {loading && <div className="text-center py-12 text-slate-500">Loading report...</div>}
        {!loading && data && type === 'profit-loss' && <PLReport data={data} />}
        {!loading && data && type === 'sales' && <SalesReport data={data} />}
        {!loading && data && type === 'purchases' && <PurchasesReport data={data} />}
        {!loading && data && type === 'stock' && <StockReport data={data} />}
        {!loading && data && type === 'installments' && <InstallmentReport data={data} />}
        {!loading && data && type === 'expenses' && <ExpenseReport data={data} />}
        {!loading && data && type === 'customers' && <CustomerReport data={data} />}
        {!loading && data && type === 'suppliers' && <SupplierReport data={data} />}
        {!loading && data && type === 'daily-closing' && <DailyClosingReport data={data} />}
        {!loading && !data && <div className="text-center py-12 text-slate-500">Select a report type to view data</div>}
      </div>
    </div>
  )
}

function PLReport({ data }: { data: any }) {
  const num = (v: any) => Number(v || 0)
  const expenseData = Object.entries(data?.expenseByCategory || {}).map(([name, value]) => ({ name, value }))
  const totalSales = num(data?.totalSales)
  const cogs = num(data?.cogs)
  const grossProfit = num(data?.grossProfit)
  const totalExpenses = num(data?.totalExpenses)
  const netProfit = num(data?.netProfit)
  const saleCount = num(data?.saleCount)
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-lg border border-slate-200 p-3">
        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <DollarSign className="w-4 h-4 text-white" />
          </div>
          Profit & Loss Statement
        </h3>
        <div className="space-y-2 text-sm">
          <Row label="Total Sales" value={totalSales} bold />
          <Row label="Cost of Goods Sold (COGS)" value={-cogs} negative />
          <div className="border-t pt-2 mt-2">
            <Row label="Gross Profit" value={grossProfit} bold highlight={grossProfit >= 0 ? 'green' : 'red'} />
          </div>
          <Row label="Operating Expenses" value={-totalExpenses} negative />
          <div className="border-t pt-2 mt-2">
            <Row label="Net Profit / Loss" value={netProfit} bold highlight={netProfit >= 0 ? 'green' : 'red'} />
          </div>
          <p className="text-xs text-slate-500 mt-2">Based on {saleCount} sales transactions</p>
        </div>
      </div>
      {expenseData.length > 0 && (
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <h3 className="font-bold text-slate-900 mb-3">Expense Breakdown</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={expenseData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={(e: any) => `${e.name}: ${formatCurrency(e.value)}`}>
                {expenseData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function SalesReport({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatBox label="Total Sales" value={formatCurrency(data?.summary?.totalAmount || 0)} icon={ShoppingCart} gradient="from-emerald-500 to-teal-600" />
        <StatBox label="Total Paid" value={formatCurrency(data?.summary?.totalPaid || 0)} icon={DollarSign} gradient="from-blue-500 to-cyan-600" />
        <StatBox label="Total Profit" value={formatCurrency(data?.summary?.totalProfit || 0)} icon={TrendingUp} gradient="from-purple-500 to-fuchsia-600" />
        <StatBox label="Invoices" value={String(data?.summary?.count || 0)} icon={Receipt} gradient="from-amber-500 to-orange-600" />
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left p-3">Invoice</th>
              <th className="text-left p-3">Customer</th>
              <th className="text-left p-3">Date</th>
              <th className="text-left p-3">Type</th>
              <th className="text-right p-3">Total</th>
              <th className="text-right p-3">Profit</th>
            </tr>
          </thead>
          <tbody>
            {(data?.sales || []).map((s: any) => (
              <tr key={s.id} className="border-b hover:bg-slate-50">
                <td className="p-3 font-mono text-xs">{s.invoiceNumber}</td>
                <td className="p-3">{s.customerName}</td>
                <td className="p-3">{formatDate(s.date)}</td>
                <td className="p-3"><Badge variant="secondary" className="text-[10px]">{s.saleType}</Badge></td>
                <td className="p-3 text-right font-medium">{formatCurrency(s.totalAmount)}</td>
                <td className="p-3 text-right text-emerald-600">{formatCurrency(s.items.reduce((a: number, it: any) => a + (it.total - it.costPrice * it.quantity), 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function PurchasesReport({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatBox label="Total Purchases" value={formatCurrency(data?.summary?.totalCost || 0)} icon={Truck} gradient="from-blue-500 to-cyan-600" />
        <StatBox label="Total Paid" value={formatCurrency(data?.summary?.totalPaid || 0)} icon={DollarSign} gradient="from-emerald-500 to-teal-600" />
        <StatBox label="Outstanding" value={formatCurrency(data?.summary?.totalOutstanding || 0)} icon={CreditCard} gradient="from-rose-500 to-pink-600" />
        <StatBox label="Invoices" value={String(data?.summary?.count || 0)} icon={Receipt} gradient="from-purple-500 to-fuchsia-600" />
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left p-3">Invoice</th>
              <th className="text-left p-3">Supplier</th>
              <th className="text-left p-3">Date</th>
              <th className="text-right p-3">Total</th>
              <th className="text-right p-3">Paid</th>
              <th className="text-right p-3">Balance</th>
            </tr>
          </thead>
          <tbody>
            {(data?.purchases || []).map((p: any) => (
              <tr key={p.id} className="border-b hover:bg-slate-50">
                <td className="p-3 font-mono text-xs">{p.invoiceNumber}</td>
                <td className="p-3">{p.supplier?.name}</td>
                <td className="p-3">{formatDate(p.date)}</td>
                <td className="p-3 text-right font-medium">{formatCurrency(p.totalCost)}</td>
                <td className="p-3 text-right text-emerald-600">{formatCurrency(p.paidAmount)}</td>
                <td className="p-3 text-right text-rose-600">{p.remainingBalance > 0 ? formatCurrency(p.remainingBalance) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function StockReport({ data }: { data: any }) {
  const products = data?.products || []
  const totalAccessoryUnits = products.reduce((sum: number, p: any) => sum + (Number(p.quantity) || 0), 0)
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatBox label="Total Mobiles" value={String(data?.summary?.totalMobiles || 0)} icon={Boxes} gradient="from-emerald-500 to-teal-600" />
        <StatBox label="Available" value={String(data?.summary?.available || 0)} icon={Boxes} gradient="from-blue-500 to-cyan-600" />
        <StatBox label="Product Units" value={String(totalAccessoryUnits)} icon={Boxes} gradient="from-cyan-500 to-blue-600" />
        <StatBox label="Stock Value" value={formatCurrency(data?.summary?.stockValue || 0)} icon={DollarSign} gradient="from-amber-500 to-orange-600" />
        <StatBox label="Total Value" value={formatCurrency(data?.summary?.totalValue || 0)} icon={DollarSign} gradient="from-purple-500 to-fuchsia-600" />
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left p-3">IMEI</th>
              <th className="text-left p-3">Mobile</th>
              <th className="text-left p-3">Status</th>
              <th className="text-right p-3">Cost</th>
              <th className="text-right p-3">Sell Price</th>
            </tr>
          </thead>
          <tbody>
            {(data?.mobiles || []).map((m: any) => (
              <tr key={m.id} className="border-b hover:bg-slate-50">
                <td className="p-3 font-mono text-xs">{m.imei1}</td>
                <td className="p-3">{m.brand} {m.model}</td>
                <td className="p-3"><Badge variant="secondary" className="text-[10px]">{m.status}</Badge></td>
                <td className="p-3 text-right">{formatCurrency(m.landedCost)}</td>
                <td className="p-3 text-right font-medium">{formatCurrency(m.sellingPrice)}</td>
              </tr>
            ))}
            {(data?.mobiles || []).length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-sm text-slate-500">No IMEI-tracked mobiles found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-3 border-b bg-slate-50">
          <h3 className="font-bold text-sm">Catalog Product Stock</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="text-left p-3">Product</th>
                <th className="text-left p-3">SKU / Category</th>
                <th className="text-right p-3">Quantity</th>
                <th className="text-right p-3">Unit Cost</th>
                <th className="text-right p-3">Stock Value</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p: any) => (
                <tr key={p.id} className="border-b hover:bg-slate-50">
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3 text-slate-500">{p.sku || p.category?.name || '—'}</td>
                  <td className="p-3 text-right font-semibold">{p.quantity}</td>
                  <td className="p-3 text-right">{formatCurrency(p.landedCost || p.purchasePrice || 0)}</td>
                  <td className="p-3 text-right font-medium text-blue-700">{formatCurrency((p.landedCost || p.purchasePrice || 0) * (p.quantity || 0))}</td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-sm text-slate-500">No accessory stock found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function InstallmentReport({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatBox label="Total Contracts" value={String(data?.summary?.count || 0)} icon={CreditCard} gradient="from-purple-500 to-fuchsia-600" />
        <StatBox label="Active" value={String(data?.summary?.activeCount || 0)} icon={CreditCard} gradient="from-emerald-500 to-teal-600" />
        <StatBox label="Outstanding" value={formatCurrency(data?.summary?.totalOutstanding || 0)} icon={DollarSign} gradient="from-rose-500 to-pink-600" />
        <StatBox label="Overdue" value={String(data?.summary?.overdueCount || 0)} icon={Receipt} gradient="from-amber-500 to-orange-600" />
      </div>
      <div className="bg-white rounded-lg border border-slate-200 p-3">
        <h3 className="font-bold mb-3 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4 text-white" />
          </div>
          Overdue Installments
        </h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {(data?.overdueSchedules || []).map((s: any) => (
            <div key={s.id} className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-sm">
              <div className="flex justify-between">
                <span className="font-medium">{s.contract?.customer?.name}</span>
                <span className="text-rose-600 font-bold">{formatCurrency(s.amount - s.paidAmount)}</span>
              </div>
              <p className="text-xs text-slate-600">Due: {formatDate(s.dueDate)} • Contract: {s.contract?.contractNumber}</p>
            </div>
          ))}
          {(data?.overdueSchedules?.length === 0) && <p className="text-center text-sm text-slate-500 py-4">No overdue installments</p>}
        </div>
      </div>
    </div>
  )
}

function ExpenseReport({ data }: { data: any }) {
  const summary = data?.summary || {}
  const byCat = Object.entries(summary.byCategory || {}).map(([name, value]) => ({ name, value }))
  const expenses = data?.expenses || []
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatBox label="Total Expenses" value={formatCurrency(summary.total || 0)} icon={Receipt} gradient="from-rose-500 to-pink-600" />
        <StatBox label="Categories" value={String(byCat.length)} icon={Boxes} gradient="from-blue-500 to-cyan-600" />
        <StatBox label="Entries" value={String(summary.count || 0)} icon={Receipt} gradient="from-amber-500 to-orange-600" />
      </div>
      <div className="bg-white rounded-lg border border-slate-200 p-3">
        <h3 className="font-bold mb-3 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center">
            <Receipt className="w-4 h-4 text-white" />
          </div>
          By Category
        </h3>
        {byCat.filter((c: any) => c.value > 0).length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byCat.filter((c: any) => c.value > 0)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="value" fill="#ef4444" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-8">
            <Receipt className="w-8 h-8 text-slate-200 mx-auto mb-1" />
            <p className="text-xs text-slate-500">No expenses found for this period</p>
          </div>
        )}
      </div>
      {/* Recent expenses table */}
      {expenses.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-3 border-b bg-slate-50">
            <h3 className="font-bold text-sm">Recent Expenses ({expenses.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="text-left p-3">Date</th>
                  <th className="text-left p-3">Category</th>
                  <th className="text-left p-3">Description</th>
                  <th className="text-right p-3">Amount</th>
                </tr>
              </thead>
              <tbody>
                {expenses.slice(0, 20).map((e: any, i: number) => (
                  <tr key={e.id || i} className="border-b hover:bg-slate-50">
                    <td className="p-3 whitespace-nowrap text-slate-500 text-xs">{formatDate(e.date)}</td>
                    <td className="p-3"><Badge variant="secondary" className="text-[9px] bg-slate-100 text-slate-600">{e.category?.name || '—'}</Badge></td>
                    <td className="p-3 text-slate-700 truncate max-w-[200px]">{e.description || '-'}</td>
                    <td className="p-3 text-right font-bold text-rose-600 whitespace-nowrap">{formatCurrency(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function CustomerReport({ data }: { data: any }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b">
          <tr>
            <th className="text-left p-3">Customer</th>
            <th className="text-left p-3">Phone</th>
            <th className="text-left p-3">Type</th>
            <th className="text-right p-3">Purchases</th>
            <th className="text-right p-3">Outstanding</th>
          </tr>
        </thead>
        <tbody>
          {(data?.customers || []).map((c: any) => (
            <tr key={c.id} className="border-b hover:bg-slate-50">
              <td className="p-3 font-medium">{c.name}</td>
              <td className="p-3">{c.phone}</td>
              <td className="p-3"><Badge variant="secondary" className="text-[10px]">{c.customerType}</Badge></td>
              <td className="p-3 text-right">{formatCurrency(c.totalPurchases)}</td>
              <td className="p-3 text-right text-rose-600">{c.outstanding > 0 ? formatCurrency(c.outstanding) : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SupplierReport({ data }: { data: any }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b">
          <tr>
            <th className="text-left p-3">Supplier</th>
            <th className="text-right p-3">Purchases</th>
            <th className="text-right p-3">Paid</th>
            <th className="text-right p-3">Outstanding</th>
          </tr>
        </thead>
        <tbody>
          {(data?.suppliers || []).map((s: any) => (
            <tr key={s.id} className="border-b hover:bg-slate-50">
              <td className="p-3 font-medium">{s.name}</td>
              <td className="p-3 text-right">{formatCurrency(s.totalPurchases)}</td>
              <td className="p-3 text-right text-emerald-600">{formatCurrency(s.totalPaid)}</td>
              <td className="p-3 text-right text-rose-600">{s.outstanding > 0 ? formatCurrency(s.outstanding) : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DailyClosingReport({ data }: { data: any }) {
  const num = (v: any) => Number(v || 0)
  const difference = num(data?.difference)
  const roundedDiff = Math.abs(difference) < 0.01 ? 0 : difference
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-lg border border-slate-200 p-3">
        <h3 className="font-bold mb-3 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <DollarSign className="w-4 h-4 text-white" />
          </div>
          Daily Closing - {formatDate(data?.date)}
        </h3>
        <div className="space-y-2 text-sm">
          <Row label="Opening Cash" value={num(data?.openingCash)} />
          <Row label="Cash Sales" value={num(data?.cashSales)} highlight="green" />
          <Row label="Installment Advance" value={num(data?.installmentAdvance)} highlight="green" />
          <Row label="Installment Collections" value={num(data?.installmentCollections)} highlight="green" />
          <Row label="Purchases Paid" value={-num(data?.purchasesPaid)} negative />
          <Row label="Expenses" value={-num(data?.totalExpenses)} negative />
          <Row label="Supplier Payments" value={-num(data?.supplierPaid)} negative />
          <div className="border-t pt-2 mt-2">
            <Row label="Expected Closing Cash" value={num(data?.expectedClosing)} bold />
            <Row label="Actual Cash in Hand" value={num(data?.actualClosing)} bold highlight={num(data?.actualClosing) >= num(data?.expectedClosing) ? 'green' : 'red'} />
            {roundedDiff !== 0 && (
              <Row label="Difference" value={roundedDiff} bold highlight="red" />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, bold, negative, highlight }: { label: string; value: number | undefined | null; bold?: boolean; negative?: boolean; highlight?: string }) {
  const numValue = Number(value || 0)
  const colorClass = highlight === 'green' ? 'text-emerald-700' : highlight === 'red' ? 'text-rose-700' : negative ? 'text-rose-600' : ''
  return (
    <div className={`flex justify-between ${bold ? 'font-semibold' : ''}`}>
      <span className="text-slate-600">{label}</span>
      <span className={colorClass}>{formatCurrency(numValue)}</span>
    </div>
  )
}

function StatBox({ label, value, icon: Icon, gradient }: { label: string; value: string; icon: any; gradient: string }) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-3">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm`}>
          <Icon className="w-4 h-4 text-white" strokeWidth={2} />
        </div>
      </div>
      <p className="text-lg font-bold text-slate-900">{value}</p>
    </div>
  )
}
