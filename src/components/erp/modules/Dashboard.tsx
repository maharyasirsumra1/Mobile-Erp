'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import StatCard from '../ui/StatCard'
import { useAppStore } from '@/lib/store'
import { formatCurrency, formatDate } from '@/lib/helpers'
import { toast } from 'sonner'
import {
  DollarSign, ShoppingCart, TrendingUp, Wallet, Banknote, Users, Truck,
  Package, AlertTriangle, Clock, ArrowRight, Smartphone, Boxes, Receipt, CreditCard,
  Sparkles, Plus, FileBarChart, LayoutDashboard, Award, CheckCircle2, RefreshCw,
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'

type Period = 'today' | 'week' | 'month' | 'overall'

const PERIOD_LABELS: Record<Period, string> = {
  today: 'Today',
  week: 'This Week',
  month: 'This Month',
  overall: 'Overall',
}

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>('today')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const { setView } = useAppStore()
  const warningsShown = useRef(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/dashboard?period=${period}`)
      const d = await res.json()
      setData(d)
    } catch {
      toast.error('Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }, [period])

  useEffect(() => { load() }, [load])

  // Refresh immediately after purchases, sales, expenses or other modules
  // commit a change, instead of waiting for the user to reload the dashboard.
  useEffect(() => {
    const refresh = () => { load() }
    window.addEventListener('erp:data-changed', refresh)
    return () => window.removeEventListener('erp:data-changed', refresh)
  }, [load])

  useEffect(() => {
    if (data && !warningsShown.current) {
      warningsShown.current = true
      const { stock, installments } = data
      if (stock?.lowStockProducts?.length > 0) {
        toast.warning(`${stock.lowStockProducts.length} products low on stock`, {
          description: stock.lowStockProducts.slice(0, 3).map((p: any) => `${p.name} (${p.quantity} left)`).join(', '),
          duration: 5000,
        })
      }
      if (installments?.overdueInstallments?.length > 0) {
        toast.error(`${installments.overdueInstallments.length} overdue installments`, {
          description: formatCurrency(installments.overdueInstallments.reduce((a: number, s: any) => a + (s.amount - s.paidAmount), 0)) + ' pending',
          duration: 5000,
        })
      }
    }
  }, [data])

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
    </div>
  )
  if (!data) return <div className="text-center py-12 text-rose-500 text-sm">Failed to load dashboard</div>

  const { financial, stock, installments, business, charts, recentSales } = data

  // Use period-specific values from API
  const sales = financial.periodSales || 0
  const purchases = financial.periodPurchases || 0
  const grossProfit = financial.periodGrossProfit || 0
  const netProfit = financial.periodNetProfit || 0
  const expenses = financial.periodExpenses || 0
  const salesCount = financial.periodSalesCount || 0

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
            <LayoutDashboard className="w-4 h-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Dashboard</h1>
            <p className="text-[11px] text-slate-500">{new Date().toLocaleDateString('en-PK', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' })}</p>
          </div>
        </div>
        <div className="flex w-full sm:w-auto items-center gap-2">
          {/* Period filter */}
          <div className="flex flex-1 sm:flex-none items-center overflow-x-auto bg-slate-100 rounded-xl p-0.5 gap-0.5">
            {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  period === p
                    ? 'bg-white text-emerald-700 shadow-sm font-semibold'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          <button onClick={load} className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600" title="Refresh">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <QuickAction label="New Sale" icon={ShoppingCart} gradient="from-violet-500 to-purple-600" onClick={() => setView({ module: 'pos' })} />
        <QuickAction label="Purchase" icon={Truck} gradient="from-rose-500 to-pink-600" onClick={() => setView({ module: 'purchases' })} />
        <QuickAction label="Collect" icon={CreditCard} gradient="from-emerald-500 to-teal-600" onClick={() => setView({ module: 'installments' })} />
        <QuickAction label="Reports" icon={FileBarChart} gradient="from-indigo-500 to-violet-600" onClick={() => setView({ module: 'reports' })} />
      </div>

      {/* Financial Overview — responds to period filter */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <StatCard title={`${PERIOD_LABELS[period]} Sales`} value={sales} isCurrency icon={ShoppingCart} color="emerald" subtitle={`${salesCount} invoices`} />
        <StatCard title={`${PERIOD_LABELS[period]} Purchases`} value={purchases} isCurrency icon={Truck} color="blue" />
        <StatCard title="Gross Profit" value={grossProfit} isCurrency icon={TrendingUp} color="cyan" />
        <StatCard title="Net Profit" value={netProfit} isCurrency icon={DollarSign} color={netProfit >= 0 ? 'emerald' : 'rose'} />
        <StatCard title="Expenses" value={expenses} isCurrency icon={Receipt} color="rose" />
        <StatCard title="Cash in Hand" value={financial.cashInHand} isCurrency icon={Wallet} color="amber" />
        <StatCard title="Bank Balance" value={financial.bankBalance} isCurrency icon={Banknote} color="green" />
        <StatCard title="Receivables" value={financial.totalReceivables} isCurrency icon={CreditCard} color="purple" onClick={() => setView({ module: 'installments' })} />
      </div>
      {/* Row 1: Sales Chart + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Sales Chart */}
        <div className="lg:col-span-2 section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <TrendingUp className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Sales & Expenses (7 days)</h3>
            </div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Sales</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />Expenses</span>
            </div>
          </div>
          <div className="p-3">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={charts.daily}>
                <defs>
                  <linearGradient id="cS" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.25} /><stop offset="95%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                  <linearGradient id="cE" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} /><stop offset="95%" stopColor="#ef4444" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '8px', fontSize: '11px', border: '1px solid #e2e8f0' }} />
                <Area type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={2.5} fill="url(#cS)" />
                <Area type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2.5} fill="url(#cE)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <ShoppingCart className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Recent Sales</h3>
            </div>
            <button onClick={() => setView({ module: 'pos', sub: 'history' })} className="text-[10px] text-emerald-600 hover:underline">View all</button>
          </div>
          <div className="divide-y divide-slate-100 max-h-[238px] overflow-y-auto sidebar-scroll">
            {recentSales.length === 0 && (
              <div className="p-6 text-center">
                <ShoppingCart className="w-8 h-8 text-slate-200 mx-auto mb-1.5" />
                <p className="text-xs text-slate-500">No sales yet</p>
              </div>
            )}
            {recentSales.map((s: any) => (
              <div key={s.id} className="flex items-center gap-2 p-2.5 hover:bg-slate-50 cursor-pointer">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${s.saleType === 'CASH' ? 'bg-emerald-50' : 'bg-violet-50'}`}>
                  <ShoppingCart className={`w-3.5 h-3.5 ${s.saleType === 'CASH' ? 'text-emerald-600' : 'text-violet-600'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{s.invoiceNumber}</p>
                  <p className="text-[10px] text-slate-500 truncate">{s.customerName} • {formatDate(s.date)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold">{formatCurrency(s.totalAmount)}</p>
                  <span className={`text-[9px] px-1 py-0 rounded-full ${s.saleType === 'CASH' ? 'bg-emerald-100 text-emerald-700' : 'bg-violet-100 text-violet-700'}`}>{s.saleType}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Stock Summary + Installments + Low Stock + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
        {/* Stock Summary */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                <Smartphone className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Stock Summary</h3>
            </div>
            <button onClick={() => setView({ module: 'mobiles' })} className="text-[10px] text-emerald-600 hover:underline">View</button>
          </div>
          <div className="p-3 space-y-2">
            <StockRow label="Total Mobiles" value={stock.totalMobiles} color="text-slate-700" />
            <StockRow label="Available" value={stock.availableMobiles} color="text-emerald-600" />
            <StockRow label="Sold" value={stock.soldMobiles} color="text-blue-600" />
            <StockRow label="On Installment" value={stock.installmentMobiles} color="text-violet-600" />
            <StockRow label="Damaged" value={stock.damagedMobiles} color="text-rose-600" />
            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-medium">Stock Value</span>
              <span className="text-sm font-bold text-amber-600">{formatCurrency(stock.stockValue)}</span>
            </div>
          </div>
        </div>

        {/* Installment Alerts */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center">
                <CreditCard className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Installments</h3>
            </div>
            <button onClick={() => setView({ module: 'installments' })} className="text-[10px] text-emerald-600 hover:underline">View</button>
          </div>
          <div className="p-3 space-y-2">
            <StockRow label="Due Today" value={installments.dueToday.length} color="text-amber-600" />
            <StockRow label="Due Tomorrow" value={installments.dueTomorrow.length} color="text-cyan-600" />
            <StockRow label="Due This Week" value={installments.dueThisWeekCount} color="text-blue-600" />
            <StockRow label="Overdue" value={installments.overdueInstallments.length} color="text-rose-600" />
            <StockRow label="Completed" value={installments.completedInstallments} color="text-emerald-600" />
            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-medium">Payables</span>
              <span className="text-sm font-bold text-rose-600">{formatCurrency(financial.supplierPayables)}</span>
            </div>
          </div>
        </div>

        {/* Low Stock */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <AlertTriangle className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Low Stock</h3>
            </div>
            <span className="badge-warning text-[9px] px-1.5 py-0.5 rounded-full font-medium">{stock.lowStockProducts?.length || 0}</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[180px] overflow-y-auto sidebar-scroll">
            {(stock.lowStockProducts || []).length === 0 ? (
              <div className="p-4 text-center"><p className="text-[11px] text-slate-500">All products well stocked</p></div>
            ) : (
              stock.lowStockProducts.map((p: any) => (
                <div key={p.id} className="flex items-center justify-between p-2">
                  <span className="text-[11px] text-slate-700 truncate flex-1">{p.name}</span>
                  <span className="text-[11px] font-bold text-rose-600 ml-2">{p.quantity}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Products */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <Sparkles className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Top Products</h3>
            </div>
          </div>
          <div className="divide-y divide-slate-100 max-h-[180px] overflow-y-auto sidebar-scroll">
            {charts.topBrands.length === 0 ? (
              <div className="p-4 text-center"><p className="text-[11px] text-slate-500">No sales data</p></div>
            ) : (
              charts.topBrands.map((b: any, i: number) => (
                <div key={i} className="flex items-center gap-2 p-2">
                  <div className={`w-5 h-5 rounded flex items-center justify-center text-white font-bold text-[10px] ${
                    i === 0 ? 'bg-gradient-to-br from-amber-400 to-yellow-500' : i === 1 ? 'bg-gradient-to-br from-slate-400 to-slate-500' : i === 2 ? 'bg-gradient-to-br from-orange-600 to-amber-700' : 'bg-slate-300'
                  }`}>{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium truncate">{b.name}</p>
                    <p className="text-[9px] text-slate-500">{b.qty} sold</p>
                  </div>
                  <p className="text-[11px] font-bold text-emerald-700">{formatCurrency(b.total)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Business Info Bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
        <BusinessStat label="Customers" value={business.totalCustomers} icon={Users} onClick={() => setView({ module: 'customers' })} />
        <BusinessStat label="Suppliers" value={business.totalSuppliers} icon={Truck} onClick={() => setView({ module: 'suppliers' })} />
        <BusinessStat label="Employees" value={business.activeEmployees} icon={Users} onClick={() => setView({ module: 'employees' })} />
        <BusinessStat label="Sales Invoices" value={business.totalSalesInvoices} icon={Receipt} />
        <BusinessStat label="Purchase Invoices" value={business.totalPurchaseInvoices} icon={Truck} />
      </div>

      {/* Row 3: Employee of Month + Stock Valuation by Model + Low Stock by Model */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Employee of the Month */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <Award className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Employee of the Month</h3>
            </div>
          </div>
          <div className="p-4">
            {data.employeeOfMonth ? (
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-lg shadow-md shrink-0">
                  {data.employeeOfMonth.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{data.employeeOfMonth.name}</p>
                  <p className="text-[10px] text-slate-500">{data.employeeOfMonth.jobRole || 'Staff'}</p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-semibold">Sales</p>
                      <p className="text-xs font-bold text-emerald-600">{formatCurrency(data.employeeOfMonth.monthSales)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-semibold">Commission</p>
                      <p className="text-xs font-bold text-violet-600">{formatCurrency(data.employeeOfMonth.commission)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-slate-500 uppercase font-semibold">Count</p>
                      <p className="text-xs font-bold text-blue-600">{data.employeeOfMonth.salesCount}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <Award className="w-8 h-8 text-slate-200 mx-auto mb-1.5" />
                <p className="text-xs text-slate-500">No sales this month yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Stock Valuation by Model */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                <Boxes className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Stock Valuation by Model</h3>
            </div>
          </div>
          <div className="p-3">
            {data.stockValuationByModel && data.stockValuationByModel.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data.stockValuationByModel} layout="vertical" margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 9 }} stroke="#94a3b8" tickFormatter={(v) => `${v / 1000}k`} />
                  <YAxis type="category" dataKey="label" tick={{ fontSize: 9 }} stroke="#94a3b8" width={80} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '8px', fontSize: '11px', border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="totalCost" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Cost Value" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-6">
                <Boxes className="w-8 h-8 text-slate-200 mx-auto mb-1.5" />
                <p className="text-xs text-slate-500">No stock data</p>
              </div>
            )}
          </div>
        </div>

        {/* Low Stock by Model */}
        <div className="section-card">
          <div className="section-card-header">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center">
                <AlertTriangle className="w-3 h-3 text-white" />
              </div>
              <h3 className="section-card-title">Low Stock by Model</h3>
            </div>
            <span className="badge-danger text-[9px] px-1.5 py-0.5 rounded-full font-medium">{data.lowStockByModel?.length || 0}</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[210px] overflow-y-auto sidebar-scroll">
            {(!data.lowStockByModel || data.lowStockByModel.length === 0) ? (
              <div className="p-4 text-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                <p className="text-[11px] text-slate-500">All models well stocked</p>
              </div>
            ) : (
              data.lowStockByModel.map((item: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
                      <Smartphone className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-700 truncate">{item.label}</span>
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ml-2 ${item.availableUnits === 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                    {item.availableUnits === 0 ? 'Out of Stock' : `${item.availableUnits} left`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function QuickAction({ label, icon: Icon, gradient, onClick }: { label: string; icon: any; gradient: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex basis-[calc(50%-0.25rem)] sm:basis-auto sm:flex-none items-center justify-center gap-1.5 px-2.5 py-2 bg-gradient-to-r ${gradient} rounded-xl text-xs font-semibold text-white shadow-sm hover:shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]`}>
      <Icon className="w-3.5 h-3.5" strokeWidth={2.2} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

function StockRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[11px] text-slate-600">{label}</span>
      <span className={`text-sm font-bold ${color}`}>{value}</span>
    </div>
  )
}

function BusinessStat({ label, value, icon: Icon, onClick }: { icon: any; label: string; value: number; onClick?: () => void }) {
  return (
    <button onClick={onClick} disabled={!onClick} className="stat-card text-left disabled:cursor-default">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" strokeWidth={2} />
        <span className="text-[11px] text-slate-600 flex-1">{label}</span>
        <span className="text-sm font-bold text-slate-900">{value}</span>
      </div>
    </button>
  )
}
