'use client'

import { useEffect, useState } from 'react'
import { Printer, Download, CheckCircle2, ArrowLeft, User, Smartphone, CreditCard, DollarSign, Calendar } from 'lucide-react'
import { formatCurrency, formatDate, formatDateTime, SHOP, printDocument, setCurrencySymbol } from '@/lib/helpers'
import { Button } from '@/components/ui/button'

interface InstallmentReceiptProps {
  contract: any
  detail?: any
  onBack: () => void
}

export default function InstallmentReceipt({ contract, detail, onBack }: InstallmentReceiptProps) {
  const [profile, setProfile] = useState<any>(null)
  const fullDetail = detail || contract
  const schedule = fullDetail?.schedule || []
  const payments = fullDetail?.payments || []
  const customer = fullDetail?.customer || { name: contract.customerName }
  const sale = fullDetail?.sale

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => { setProfile(data.profile || null); setCurrencySymbol(data.profile?.currencySymbol) })
      .catch(() => {})
  }, [])

  const handlePrint = () => { void printDocument(`Installment-${contract.contractNumber}.pdf`, false) }
  const handleDownloadPDF = () => { void printDocument(`Installment-${contract.contractNumber}.pdf`, true) }

  const totalPaid = payments.reduce((sum: number, p: any) => sum + p.totalPaid, 0) + (contract.advancePayment || 0)
  const progressPct = contract.totalAmount > 0 ? ((contract.totalAmount - contract.remainingAmount) / contract.totalAmount) * 100 : 0

  return (
    <div className="space-y-4">
      {/* Action bar (no print) */}
      <div className="bg-gradient-to-r from-purple-500 to-fuchsia-600 rounded-xl p-4 flex items-center justify-between no-print">
        <div className="flex items-center gap-3 text-white">
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Installment Contract</h2>
            <p className="text-xs text-white/80 font-mono">{contract.contractNumber}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onBack} className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadPDF} className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white">
            <Download className="w-4 h-4 mr-1" /> Download PDF
          </Button>
          <Button size="sm" onClick={handlePrint} className="bg-white text-purple-700 hover:bg-white/90">
            <Printer className="w-4 h-4 mr-1" /> Print
          </Button>
        </div>
      </div>

      {/* Receipt preview — printable */}
      <div className="flex justify-center no-print">
        <div className="bg-white shadow-lg rounded-lg w-full max-w-2xl">
          <InstallmentReceiptContent contract={contract} detail={fullDetail} profile={profile} />
        </div>
      </div>

      {/* Print-only receipt */}
      <div className="hidden print:block print-full-page">
        <InstallmentReceiptContent contract={contract} detail={fullDetail} profile={profile} />
      </div>
    </div>
  )
}

function InstallmentReceiptContent({ contract, detail, profile }: { contract: any; detail: any; profile?: any }) {
  const shop = {
    name: profile?.shopName && !['My Mobile Shop', 'Mobile World'].includes(profile.shopName) ? profile.shopName : SHOP.name,
    address: profile?.address && profile.address !== 'Main Bazaar, Karachi, Pakistan' ? profile.address : SHOP.address,
    phone: profile?.phone && profile.phone !== '0300-1234567' ? profile.phone : SHOP.phone,
    logo: profile?.logo || '/logo.png',
    footer: profile?.receiptFooter || 'This is a computer-generated installment contract. Both parties agree to the payment schedule above.',
  }

  const schedule = detail?.schedule || []
  const payments = detail?.payments || []
  const customer = detail?.customer || { name: contract.customer?.name }

  return (
    <div className="p-6 font-mono text-xs w-full max-w-full box-border overflow-hidden">
      {/* Shop Header */}
      <div className="text-center mb-4 pb-3 border-b-2 border-slate-800">
        <img src={shop.logo} alt="Shop logo" className="mx-auto mb-2 max-h-20 max-w-[70mm] object-contain" />
        <p className="font-bold text-xl">{shop.name}</p>
        <p className="text-[11px]">{shop.address}</p>
        <p className="text-[11px]">Phone: {shop.phone}</p>
      </div>

      {/* Title */}
      <div className="text-center mb-4 py-2 bg-purple-50 rounded">
        <p className="font-bold text-base text-purple-900">INSTALLMENT CONTRACT</p>
        <p className="text-[11px] text-purple-700">Official Payment Agreement</p>
      </div>

      {/* Contract Info */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="border border-slate-300 rounded p-2">
          <p className="text-[9px] text-slate-500 uppercase">Contract Number</p>
          <p className="font-bold text-sm">{contract.contractNumber}</p>
        </div>
        <div className="border border-slate-300 rounded p-2">
          <p className="text-[9px] text-slate-500 uppercase">Contract Date</p>
          <p className="font-bold text-sm">{formatDate(contract.createdAt || contract.startDate)}</p>
        </div>
        <div className="border border-slate-300 rounded p-2">
          <p className="text-[9px] text-slate-500 uppercase">Status</p>
          <p className="font-bold text-sm">{contract.status}</p>
        </div>
        <div className="border border-slate-300 rounded p-2">
          <p className="text-[9px] text-slate-500 uppercase">Total Contract Amount</p>
          <p className="font-bold text-sm">{formatCurrency(contract.totalAmount)}</p>
        </div>
      </div>

      {/* Customer Details */}
      <div className="mb-4">
        <p className="font-bold bg-slate-100 px-2 py-1 border-l-4 border-blue-600 mb-2">CUSTOMER DETAILS</p>
        <div className="grid grid-cols-2 gap-3 border border-slate-300 rounded p-3">
          <div><p className="text-[9px] text-slate-500 uppercase">Name</p><p className="font-bold">{customer?.name}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">Phone</p><p className="font-bold">{customer?.phone || '—'}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">CNIC</p><p className="font-bold font-mono">{customer?.cnic || '—'}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">Address</p><p className="font-bold text-[11px]">{customer?.address || '—'}</p></div>
        </div>
      </div>

      {/* Product Details */}
      <div className="mb-4">
        <p className="font-bold bg-slate-100 px-2 py-1 border-l-4 border-violet-600 mb-2">PRODUCT DETAILS</p>
        <div className="border border-slate-300 rounded p-3">
          <div className="grid grid-cols-2 gap-3 mb-2">
            <div><p className="text-[9px] text-slate-500 uppercase">Mobile</p><p className="font-bold">{contract.mobileName || detail?.sale?.items?.[0]?.itemName || '—'}</p></div>
            <div><p className="text-[9px] text-slate-500 uppercase">IMEI Number</p><p className="font-bold font-mono">{contract.imei || '—'}</p></div>
          </div>
        </div>
      </div>

      {/* Payment Plan */}
      <div className="mb-4">
        <p className="font-bold bg-slate-100 px-2 py-1 border-l-4 border-emerald-600 mb-2">PAYMENT PLAN</p>
        <div className="grid grid-cols-2 gap-3 border border-slate-300 rounded p-3 mb-2">
          <div><p className="text-[9px] text-slate-500 uppercase">Total Contract Amount</p><p className="font-bold text-base text-purple-900">{formatCurrency(contract.totalAmount)}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">Advance Payment</p><p className="font-bold text-base text-emerald-700">{formatCurrency(contract.advancePayment)}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">Per Installment</p><p className="font-bold text-base">{formatCurrency(contract.installmentAmount)}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">Frequency</p><p className="font-bold text-base">{contract.frequency}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">No. of Installments</p><p className="font-bold text-base">{contract.numberOfInstallments}</p></div>
          <div><p className="text-[9px] text-slate-500 uppercase">Remaining</p><p className="font-bold text-base text-rose-600">{formatCurrency(contract.remainingAmount)}</p></div>
        </div>
      </div>

      {/* Payment Schedule Table */}
      <div className="mb-4">
        <p className="font-bold bg-slate-100 px-2 py-1 border-l-4 border-amber-600 mb-2">PAYMENT SCHEDULE</p>
        <table className="w-full max-w-full table-fixed border-collapse border border-slate-300 text-[11px]">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 p-1.5 text-left">#</th>
              <th className="border border-slate-300 p-1.5 text-left">Due Date</th>
              <th className="border border-slate-300 p-1.5 text-right">Amount</th>
              <th className="border border-slate-300 p-1.5 text-right">Paid</th>
              <th className="border border-slate-300 p-1.5 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {schedule.map((s: any, i: number) => (
              <tr key={s.id || i} className={s.status === 'PAID' ? 'bg-emerald-50' : s.status === 'OVERDUE' ? 'bg-rose-50' : ''}>
                <td className="border border-slate-300 p-1.5">{s.installmentNumber}</td>
                <td className="border border-slate-300 p-1.5">{formatDate(s.dueDate)}</td>
                <td className="border border-slate-300 p-1.5 text-right">{formatCurrency(s.amount)}</td>
                <td className="border border-slate-300 p-1.5 text-right text-emerald-700">{formatCurrency(s.paidAmount)}</td>
                <td className="border border-slate-300 p-1.5 text-center">{s.status}</td>
              </tr>
            ))}
            {schedule.length === 0 && <tr><td colSpan={5} className="border border-slate-300 p-2 text-center text-slate-500">No schedule items</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Payment History */}
      {payments.length > 0 && (
        <div className="mb-4">
          <p className="font-bold bg-slate-100 px-2 py-1 border-l-4 border-cyan-600 mb-2">PAYMENT HISTORY</p>
          <table className="w-full max-w-full table-fixed border-collapse border border-slate-300 text-[11px]">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-300 p-1.5 text-left">Receipt #</th>
                <th className="border border-slate-300 p-1.5 text-left">Date</th>
                <th className="border border-slate-300 p-1.5 text-left">Method</th>
                <th className="border border-slate-300 p-1.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p: any) => (
                <tr key={p.id}>
                  <td className="border border-slate-300 p-1.5 font-mono">{p.receiptNumber}</td>
                  <td className="border border-slate-300 p-1.5">{formatDate(p.date)}</td>
                  <td className="border border-slate-300 p-1.5">{p.paymentMethod}</td>
                  <td className="border border-slate-300 p-1.5 text-right font-bold text-emerald-700">{formatCurrency(p.totalPaid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary Box */}
      <div className="border-2 border-purple-600 rounded p-3 bg-purple-50 mb-4">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div><p className="text-[9px] text-purple-700 uppercase">Total Contract</p><p className="font-bold text-sm">{formatCurrency(contract.totalAmount)}</p></div>
          <div><p className="text-[9px] text-purple-700 uppercase">Total Paid</p><p className="font-bold text-sm text-emerald-700">{formatCurrency(contract.totalAmount - contract.remainingAmount)}</p></div>
          <div><p className="text-[9px] text-purple-700 uppercase">Remaining</p><p className="font-bold text-sm text-rose-700">{formatCurrency(contract.remainingAmount)}</p></div>
        </div>
      </div>

      {/* Signature Section */}
      <div className="grid grid-cols-2 gap-6 mt-8 pt-4">
        <div className="text-center">
          <div className="border-t border-slate-400 mt-12 pt-1"><p className="text-[10px] text-slate-600">Customer Signature</p></div>
        </div>
        <div className="text-center">
          <div className="border-t border-slate-400 mt-12 pt-1"><p className="text-[10px] text-slate-600">Authorized Signature</p></div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6 pt-3 border-t-2 border-slate-300 text-center">
        <p className="text-[9px] text-slate-600">{shop.footer}</p>
        <p className="text-[9px] text-slate-500 mt-1">Late payments may incur additional fees as per shop policy.</p>
        <p className="text-[10px] mt-2 font-bold">— Thank you for your business —</p>
        <p className="text-[9px] text-slate-400">Generated on {formatDateTime(new Date())}</p>
      </div>
    </div>
  )
}
