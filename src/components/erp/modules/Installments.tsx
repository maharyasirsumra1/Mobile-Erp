'use client'

import { useState, useEffect } from 'react'
import { useFetch } from '../ui/helpers'
import { useAppStore } from '@/lib/store'
import { formatCurrency, formatDate } from '@/lib/helpers'
import { Search, CreditCard, Eye, AlertTriangle, Clock, CheckCircle2, DollarSign, Calendar, TrendingUp, Wallet, Smartphone, X, ChevronRight, Download, Printer, User } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import InstallmentReceipt from '../InstallmentReceipt'

const STATUS_COLORS: Record<string, string> = {
  UPCOMING: 'bg-slate-100 text-slate-700',
  DUE_SOON: 'bg-amber-100 text-amber-700',
  DUE_TODAY: 'bg-orange-100 text-orange-700',
  PAID: 'bg-emerald-100 text-emerald-700',
  PARTIALLY_PAID: 'bg-yellow-100 text-yellow-700',
  OVERDUE: 'bg-rose-100 text-rose-700',
  WAIVED: 'bg-blue-100 text-blue-700',
  CANCELLED: 'bg-slate-200 text-slate-700',
}

const STATUS_DOT: Record<string, string> = {
  UPCOMING: 'bg-slate-400',
  DUE_SOON: 'bg-amber-500',
  DUE_TODAY: 'bg-orange-500',
  PAID: 'bg-emerald-500',
  PARTIALLY_PAID: 'bg-yellow-500',
  OVERDUE: 'bg-rose-500',
  WAIVED: 'bg-blue-500',
  CANCELLED: 'bg-slate-500',
}

type FilterType = 'all' | 'overdue' | 'due-today' | 'active' | 'completed'

export default function Installments() {
  const { view } = useAppStore()
  const initialFilter: FilterType = (view.params?.filter as FilterType) || 'all'
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>(initialFilter)
  const [viewing, setViewing] = useState<any>(null)
  const [paying, setPaying] = useState<any>(null)
  const [downloading, setDownloading] = useState<any>(null)
  const { data, loading, refetch } = useFetch<any>(`/api/installments`, [])

  const filtered = (data?.contracts || []).filter((c: any) => {
    if (search) {
      const q = search.toLowerCase()
      const matchesSearch = c.contractNumber?.toLowerCase().includes(q) ||
        c.customer?.name?.toLowerCase().includes(q) ||
        c.mobileName?.toLowerCase().includes(q) ||
        c.imei?.toLowerCase().includes(q)
      if (!matchesSearch) return false
    }
    if (filter === 'all') return true
    if (filter === 'active') return c.status === 'ACTIVE'
    if (filter === 'completed') return c.status === 'COMPLETED'
    if (filter === 'overdue') return c.nextDue?.status === 'OVERDUE'
    if (filter === 'due-today') return c.nextDue && new Date(c.nextDue.dueDate).toDateString() === new Date().toDateString()
    return true
  })

  const allContracts = data?.contracts || []
  const totalOutstanding = allContracts.filter((c: any) => c.status === 'ACTIVE').reduce((a: number, c: any) => a + c.remainingAmount, 0)
  const totalCollected = allContracts.reduce((a: number, c: any) => a + (c.totalAmount - c.remainingAmount), 0)
  const overdueCount = allContracts.filter((c: any) => c.nextDue?.status === 'OVERDUE').length
  const overdueAmount = allContracts.filter((c: any) => c.nextDue?.status === 'OVERDUE').reduce((a: number, c: any) => a + (c.nextDue?.amount - c.nextDue?.paidAmount || 0), 0)
  const dueTodayCount = allContracts.filter((c: any) => c.nextDue && new Date(c.nextDue.dueDate).toDateString() === new Date().toDateString()).length
  const activeCount = allContracts.filter((c: any) => c.status === 'ACTIVE').length

  const filterButtons: { value: FilterType; label: string; count: number; gradient: string; icon: any }[] = [
    { value: 'all', label: 'All', count: allContracts.length, gradient: 'from-slate-500 to-slate-700', icon: CreditCard },
    { value: 'active', label: 'Active', count: activeCount, gradient: 'from-emerald-500 to-teal-600', icon: TrendingUp },
    { value: 'due-today', label: 'Due Today', count: dueTodayCount, gradient: 'from-amber-500 to-orange-600', icon: Clock },
    { value: 'overdue', label: 'Overdue', count: overdueCount, gradient: 'from-rose-500 to-pink-600', icon: AlertTriangle },
    { value: 'completed', label: 'Completed', count: allContracts.filter((c: any) => c.status === 'COMPLETED').length, gradient: 'from-blue-500 to-cyan-600', icon: CheckCircle2 },
  ]

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center ">
          <CreditCard className="w-4 h-4 text-white" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Installments / Qist</h1>
          <p className="text-xs text-slate-500">Track contracts, schedules, and collect payments</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Contracts</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
              <TrendingUp className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-lg font-bold text-slate-900">{activeCount}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Outstanding</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-sm">
              <Wallet className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-xl font-bold text-rose-600">{formatCurrency(totalOutstanding)}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Collected</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
              <DollarSign className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-xl font-bold text-emerald-600">{formatCurrency(totalCollected)}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Overdue Amount</p>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-sm">
              <AlertTriangle className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
          </div>
          <p className="text-xl font-bold text-rose-600">{formatCurrency(overdueAmount)}</p>
          <p className="text-xs text-slate-500 mt-1">{overdueCount} contracts overdue</p>
        </div>
      </div>

      {/* Quick filter chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {filterButtons.map((fb) => {
          const Icon = fb.icon
          const active = filter === fb.value
          return (
            <button
              key={fb.value}
              onClick={() => setFilter(fb.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                active
                  ? `bg-gradient-to-r ${fb.gradient} text-white shadow-md`
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {fb.label}
              <span className={`text-[10px] px-1.5 rounded-full ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{fb.count}</span>
            </button>
          )
        })}
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by contract, customer, IMEI..." className="pl-9" />
        </div>
      </div>

      {/* Contracts as cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {loading && (
          <div className="col-span-2 text-center py-12 text-slate-500">Loading...</div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="col-span-2 bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
            <CreditCard className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-500">No installments found</p>
            <p className="text-xs text-slate-400 mt-1">Try a different filter or search</p>
          </div>
        )}
        {!loading && filtered.map((c: any, idx) => (
          <ContractCard
            key={c.id}
            contract={c}
            onView={() => setViewing(c)}
            onCollect={() => setPaying(c)}
            onDownload={() => setDownloading(c)}
            index={idx}
          />
        ))}
      </div>

      {viewing && <ContractDetail contract={viewing} onClose={() => setViewing(null)} onCollect={() => { setPaying(viewing); setViewing(null) }} onDownload={() => { setDownloading(viewing); setViewing(null) }} />}
      {paying && <PaymentDialog contract={paying} onClose={() => setPaying(null)} onPaid={refetch} />}
      {downloading && <DownloadContractView contract={downloading} onClose={() => setDownloading(null)} />}
    </div>
  )
}

function ContractCard({ contract, onView, onCollect, onDownload, index }: { contract: any; onView: () => void; onCollect: () => void; onDownload: () => void; index: number }) {
  const nextDue = contract.nextDue
  const isOverdue = nextDue?.status === 'OVERDUE'
  const isDueToday = nextDue && new Date(nextDue.dueDate).toDateString() === new Date().toDateString()
  const progressPct = contract.totalAmount > 0 ? ((contract.totalAmount - contract.remainingAmount) / contract.totalAmount) * 100 : 0
  const paidCount = contract.schedule?.filter((s: any) => s.status === 'PAID').length || 0
  const totalInstallments = contract.numberOfInstallments

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${
        isOverdue ? 'border-rose-200 ring-1 ring-rose-100' : 'border-slate-200'
      }`}
    >
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/30">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {contract.customer?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-slate-900 text-sm">{contract.customer?.name}</p>
              <p className="text-xs text-slate-500 font-mono">{contract.contractNumber}</p>
            </div>
          </div>
          <Badge variant={contract.status === 'ACTIVE' ? 'default' : 'secondary'} className={`text-[10px] ${contract.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : ''}`}>
            {contract.status}
          </Badge>
        </div>
        {/* Mobile info */}
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Smartphone className="w-3.5 h-3.5 text-violet-600" />
          <span className="font-medium">{contract.mobileName}</span>
          {contract.imei && <span className="font-mono text-[10px] text-slate-400">• {contract.imei}</span>}
        </div>
      </div>

      {/* Progress bar */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-2 text-xs">
          <span className="text-slate-500">Progress</span>
          <span className="font-semibold text-slate-700">{paidCount} / {totalInstallments} paid</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.5, delay: index * 0.04 + 0.2 }}
            className={`h-full rounded-full ${
              progressPct === 100 ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
              : isOverdue ? 'bg-gradient-to-r from-rose-500 to-pink-600'
              : 'bg-gradient-to-r from-violet-500 to-purple-600'
            }`}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs mb-3">
          <div>
            <p className="text-slate-500">Total</p>
            <p className="font-bold text-slate-900">{formatCurrency(contract.totalAmount)}</p>
          </div>
          <div>
            <p className="text-slate-500">Remaining</p>
            <p className="font-bold text-rose-600">{formatCurrency(contract.remainingAmount)}</p>
          </div>
        </div>

        {/* Next due */}
        {nextDue ? (
          <div className={`p-2.5 rounded-xl mb-3 flex items-center gap-2 ${
            isOverdue ? 'bg-rose-50 border border-rose-200' : isDueToday ? 'bg-orange-50 border border-orange-200' : 'bg-slate-50 border border-slate-100'
          }`}>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              isOverdue ? 'bg-rose-500' : isDueToday ? 'bg-orange-500' : 'bg-slate-400'
            }`}>
              <Clock className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs font-semibold ${isOverdue ? 'text-rose-700' : isDueToday ? 'text-orange-700' : 'text-slate-700'}`}>
                {isOverdue ? 'OVERDUE' : isDueToday ? 'DUE TODAY' : 'Next Due'}
              </p>
              <p className="text-[10px] text-slate-600">
                {formatDate(nextDue.dueDate)} • {formatCurrency(nextDue.amount - nextDue.paidAmount)}
              </p>
            </div>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[nextDue.status]}`}>
              {nextDue.status.replace(/_/g, ' ')}
            </span>
          </div>
        ) : (
          <div className="p-2.5 rounded-xl mb-3 bg-emerald-50 border border-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="text-xs text-emerald-700 font-medium">All installments cleared</span>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-3 gap-1.5">
          <Button variant="outline" size="sm" className="rounded-lg" onClick={onView} title="View details">
            <Eye className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="sm" className="rounded-lg" onClick={onDownload} title="Download PDF">
            <Download className="w-3.5 h-3.5" />
          </Button>
          {contract.status === 'ACTIVE' ? (
            <Button size="sm" className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-sm" onClick={onCollect}>
              <DollarSign className="w-3.5 h-3.5 mr-1" /> Pay
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="rounded-lg opacity-50" disabled>
              <CheckCircle2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function ContractDetail({ contract, onClose, onCollect, onDownload }: { contract: any; onClose: () => void; onCollect: () => void; onDownload: () => void }) {
  const [detail, setDetail] = useState<any>(null)
  useEffect(() => {
    setDetail(null)
    fetch(`/api/installments/${contract.id}`).then(r => r.json()).then(d => setDetail(d.contract))
  }, [contract.id, contract])

  const progressPct = contract.totalAmount > 0 ? ((contract.totalAmount - contract.remainingAmount) / contract.totalAmount) * 100 : 0

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center text-white shadow-sm">
              <CreditCard className="w-4 h-4" />
            </div>
            Contract {contract.contractNumber}
          </DialogTitle>
        </DialogHeader>
        {!detail ? <div className="py-8 text-center text-sm text-slate-500">Loading...</div> : (
          <div className="space-y-3">
            {/* Progress overview */}
            <div className="bg-gradient-to-br from-purple-50 to-fuchsia-50 rounded-2xl p-4 border border-purple-100">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs text-purple-700 font-semibold uppercase tracking-wider">Payment Progress</p>
                  <p className="text-2xl font-bold text-purple-900 mt-1">{progressPct.toFixed(0)}%</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-purple-700">Remaining</p>
                  <p className="text-xl font-bold text-rose-600">{formatCurrency(contract.remainingAmount)}</p>
                </div>
              </div>
              <div className="h-3 bg-white rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-600 rounded-full flex items-center justify-end pr-2"
                >
                  {progressPct > 15 && <span className="text-[10px] font-bold text-white">{progressPct.toFixed(0)}%</span>}
                </motion.div>
              </div>
              <div className="flex justify-between text-xs mt-2 text-purple-700">
                <span>Paid: {formatCurrency(contract.totalAmount - contract.remainingAmount)}</span>
                <span>Total: {formatCurrency(contract.totalAmount)}</span>
              </div>
            </div>

            {/* Contract info */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              <Field label="Customer" value={detail.customer?.name} icon={CreditCard} />
              <Field label="Mobile" value={detail.mobileName} icon={Smartphone} />
              <Field label="IMEI" value={detail.imei} />
              <Field label="Advance" value={formatCurrency(detail.advancePayment)} icon={DollarSign} />
              <Field label="Per Installment" value={formatCurrency(detail.installmentAmount)} />
              <Field label="Frequency" value={detail.frequency} icon={Calendar} />
              <Field label="Total Installments" value={String(detail.numberOfInstallments)} />
              <Field label="Start Date" value={formatDate(detail.startDate)} icon={Calendar} />
              <Field label="Status" value={detail.status} />
            </div>

            {/* Schedule timeline */}
            <div>
              <h4 className="font-bold text-sm mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-600" />
                Payment Schedule Timeline
              </h4>
              <div className="space-y-2">
                {detail.schedule?.map((s: any, idx: number) => {
                  const isPaid = s.status === 'PAID'
                  const isOverdue = s.status === 'OVERDUE'
                  const isDueToday = s.status === 'DUE_TODAY'
                  const isPartial = s.status === 'PARTIALLY_PAID'
                  return (
                    <motion.div
                      key={s.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className={`flex items-center gap-3 p-3 rounded-xl border ${
                        isPaid ? 'border-emerald-200 bg-emerald-50/30'
                        : isOverdue ? 'border-rose-200 bg-rose-50/30'
                        : isDueToday ? 'border-orange-200 bg-orange-50/30'
                        : isPartial ? 'border-yellow-200 bg-yellow-50/30'
                        : 'border-slate-200 bg-slate-50/30'
                      }`}
                    >
                      {/* Timeline dot */}
                      <div className="flex flex-col items-center shrink-0">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm ${
                          isPaid ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                          : isOverdue ? 'bg-gradient-to-br from-rose-500 to-pink-600'
                          : isDueToday ? 'bg-gradient-to-br from-orange-500 to-amber-600'
                          : isPartial ? 'bg-gradient-to-br from-yellow-500 to-amber-600'
                          : 'bg-gradient-to-br from-slate-400 to-slate-500'
                        }`}>
                          {isPaid ? <CheckCircle2 className="w-4 h-4" /> : s.installmentNumber}
                        </div>
                        {idx < (detail.schedule?.length || 0) - 1 && (
                          <div className={`w-0.5 h-4 ${isPaid ? 'bg-emerald-300' : 'bg-slate-200'}`} />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-slate-900">Installment #{s.installmentNumber}</p>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status]}`}>
                            {s.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Due: {formatDate(s.dueDate)} • Amount: {formatCurrency(s.amount)}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs">
                          <span className="text-slate-600">Paid: <span className="font-medium text-emerald-600">{formatCurrency(s.paidAmount)}</span></span>
                          {s.lateFee > 0 && <span className="text-rose-600">Late fee: {formatCurrency(s.lateFee)}</span>}
                          {s.paidDate && <span className="text-slate-500">Paid on: {formatDate(s.paidDate)}</span>}
                        </div>
                        {/* Mini progress for partial payments */}
                        {isPartial && (
                          <div className="h-1 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                            <div className="h-full bg-yellow-500" style={{ width: `${(s.paidAmount / s.amount) * 100}%` }} />
                          </div>
                        )}
                      </div>

                      {/* Amount remaining */}
                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-500">Remaining</p>
                        <p className={`text-sm font-bold ${isPaid ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {formatCurrency(s.amount - s.paidAmount)}
                        </p>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </div>

            {/* Payment history */}
            <div>
              <h4 className="font-bold text-sm mb-3 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                Payment History ({detail.payments?.length || 0})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {detail.payments?.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl border border-emerald-100 bg-emerald-50/30 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                        <DollarSign className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="font-mono text-xs font-semibold">{p.receiptNumber}</p>
                        <p className="text-[10px] text-slate-500">{formatDate(p.date)} • {p.paymentMethod}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">{formatCurrency(p.totalPaid)}</p>
                      {p.lateFee > 0 && <p className="text-[10px] text-rose-600">incl. {formatCurrency(p.lateFee)} late fee</p>}
                    </div>
                  </div>
                ))}
                {detail.payments?.length === 0 && <p className="text-center py-4 text-sm text-slate-500">No payments collected yet</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={onDownload} className="bg-gradient-to-r from-purple-500 to-fuchsia-600 text-white hover:from-purple-600 hover:to-fuchsia-700 border-0 shadow-md shadow-purple-500/25">
                <Download className="w-4 h-4 mr-1" /> Download PDF
              </Button>
              {detail.status === 'ACTIVE' ? (
                <Button onClick={onCollect} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25">
                  <DollarSign className="w-4 h-4 mr-1" /> Collect Payment
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  <CheckCircle2 className="w-4 h-4 mr-1" /> Completed
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function PaymentDialog({ contract, onClose, onPaid }: { contract: any; onClose: () => void; onPaid: () => void }) {
  const [form, setForm] = useState({
    amount: contract.installmentAmount,
    lateFee: 0,
    scheduleId: '',
    paymentMethod: 'CASH',
    accountType: 'CASH',
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/installments/${contract.id}`).then(r => r.json()).then(d => {
      setDetail(d.contract)
      const next = d.contract.schedule?.find((s: any) => ['OVERDUE', 'DUE_TODAY', 'UPCOMING', 'PARTIALLY_PAID'].includes(s.status))
      if (next) {
        setForm((f) => ({ ...f, scheduleId: next.id, amount: next.amount - next.paidAmount }))
      }
    })
  }, [contract.id])

  const handlePay = async () => {
    if (form.amount <= 0) { toast.error('Amount must be greater than 0'); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/installments/${contract.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      toast.success(`Payment ${data.payment.receiptNumber} collected!`)
      window.dispatchEvent(new Event('erp:data-changed'))
      onPaid(); onClose()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  const unpaidSchedules = detail?.schedule?.filter((s: any) => s.status !== 'PAID' && s.status !== 'CANCELLED') || []
  const totalToCollect = (form.amount || 0) + (form.lateFee || 0)

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] w-full sm:max-w-md max-h-[95vh] overflow-y-auto sidebar-scroll p-0 gap-0">
        {/* Gradient header */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-3 shrink-0">
          <DialogTitle className="flex items-center gap-2.5 text-white">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-bold">Collect Payment</p>
              <p className="text-[11px] text-white/80 font-mono truncate">{contract.contractNumber}</p>
            </div>
          </DialogTitle>
        </div>

        <div className="p-4 space-y-3">
          {/* Contract summary card */}
          <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-3 text-sm space-y-1 border border-slate-200">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{contract.customer?.name}</p>
                <p className="text-[10px] text-slate-500">{contract.mobileName}</p>
              </div>
            </div>
            <div className="flex justify-between pt-1"><span className="text-slate-600">Per Installment</span><span className="font-medium">{formatCurrency(contract.installmentAmount)}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">Total Contract</span><span className="font-medium">{formatCurrency(contract.totalAmount)}</span></div>
            <div className="flex justify-between pt-1 border-t border-slate-200"><span className="text-rose-600 font-medium">Remaining</span><span className="font-bold text-rose-600">{formatCurrency(contract.remainingAmount)}</span></div>
          </div>

          {/* Quick select unpaid schedule */}
          {unpaidSchedules.length > 0 && (
            <div>
              <Label className="text-xs font-semibold text-slate-700 mb-1.5 block">Select Installment</Label>
              <div className="grid grid-cols-2 gap-1.5">
                {unpaidSchedules.slice(0, 4).map((s: any) => (
                  <button
                    key={s.id}
                    onClick={() => setForm({ ...form, scheduleId: s.id, amount: s.amount - s.paidAmount })}
                    className={`p-2 rounded-lg border text-xs text-left transition ${
                      form.scheduleId === s.id
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">#{s.installmentNumber}</span>
                      <span className={`w-2 h-2 rounded-full ${STATUS_DOT[s.status]}`} />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">{formatDate(s.dueDate)}</p>
                    <p className="text-[10px] font-medium text-rose-600">{formatCurrency(s.amount - s.paidAmount)}</p>
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Leave unselected to auto-allocate to oldest unpaid</p>
            </div>
          )}

          {/* Amount + Late fee */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Amount *</Label>
              <Input type="number" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) || 0 })} className="h-9 font-bold" placeholder="0" />
            </div>
            <div>
              <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Late Fee</Label>
              <Input type="number" value={form.lateFee || ''} onChange={(e) => setForm({ ...form, lateFee: Number(e.target.value) || 0 })} className="h-9" placeholder="0" />
            </div>
          </div>

          {/* Payment method */}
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
                <SelectItem value="ONLINE">Online Transfer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Total to collect — prominent */}
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-3 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider opacity-90">Total to Collect</p>
                <p className="text-2xl font-bold">{formatCurrency(totalToCollect)}</p>
              </div>
              <div className="text-right text-[10px] opacity-90">
                <p>Amount: {formatCurrency(form.amount || 0)}</p>
                {form.lateFee > 0 && <p>Late fee: {formatCurrency(form.lateFee)}</p>}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label className="text-[11px] font-semibold text-slate-700 mb-1 block">Notes (optional)</Label>
            <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="h-9" placeholder="Reference, remarks..." />
          </div>
        </div>

        {/* Sticky footer with action buttons */}
        <div className="border-t border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 sticky bottom-0">
          <div className="text-xs">
            <span className="text-slate-500">Total: </span>
            <span className="font-bold text-emerald-700 text-base">{formatCurrency(totalToCollect)}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button
              onClick={handlePay}
              disabled={saving || form.amount <= 0}
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25"
            >
              {saving ? 'Processing...' : (<><DollarSign className="w-4 h-4 mr-1" /> Collect</>)}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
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

// ===== Download Contract View — full-page receipt with print/PDF =====
function DownloadContractView({ contract, onClose }: { contract: any; onClose: () => void }) {
  const [detail, setDetail] = useState<any>(null)

  useEffect(() => {
    setDetail(null)
    fetch(`/api/installments/${contract.id}`).then(r => r.json()).then(d => setDetail(d.contract))
  }, [contract.id])

  if (!detail) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading contract...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-slate-100 z-50 overflow-y-auto sidebar-scroll print-full-page">
      <div className="max-w-4xl mx-auto p-4">
        <InstallmentReceipt contract={contract} detail={detail} onBack={onClose} />
      </div>
    </div>
  )
}
