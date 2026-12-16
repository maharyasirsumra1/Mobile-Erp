'use client'

import { useEffect, useState } from 'react'
import { Printer, CheckCircle2, Plus, History } from 'lucide-react'
import { formatCurrency, formatDateTime, SHOP, printDocument, setCurrencySymbol } from '@/lib/helpers'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

interface ReceiptSale {
  invoiceNumber: string
  customerName: string
  customerPhone?: string
  customerCnic?: string
  customerAddress?: string
  items: any[]
  totalAmount: number
  paidAmount: number
  remainingAmount?: number
  saleType: string
  paymentMethod: string
  date?: string
  discount?: number
  tax?: number
  serviceCharges?: number
  deliveryCharges?: number
  otherCharges?: number
  subtotal?: number
  installmentData?: any
}

export default function ReceiptPrint({ sale, onNewSale, onShowHistory }: { sale: ReceiptSale; onNewSale: () => void; onShowHistory: () => void }) {
  const [profile, setProfile] = useState<any>(null)

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => { setProfile(data.profile || null); setCurrencySymbol(data.profile?.currencySymbol) })
      .catch(() => {})
  }, [])

  const handlePrint = () => { void printDocument(`Invoice-${sale.invoiceNumber}.pdf`, false) }

  const handleCopyInvoice = () => {
    navigator.clipboard.writeText(sale.invoiceNumber)
    toast.success('Invoice number copied')
  }

  return (
    <div className="space-y-4">
      {/* Success header */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 flex items-center gap-4 no-print">
        <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-emerald-900">Sale Completed!</h2>
          <p className="text-sm text-emerald-700">Invoice {sale.invoiceNumber} • {sale.saleType} sale</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-1" /> Print Receipt
          </Button>
          <Button variant="outline" size="sm" onClick={onShowHistory}>
            <History className="w-4 h-4 mr-1" /> History
          </Button>
          <Button size="sm" onClick={onNewSale} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-4 h-4 mr-1" /> New Sale
          </Button>
        </div>
      </div>

      {/* Receipt preview */}
      <div className="flex justify-center no-print">
        <div className="bg-white shadow-lg rounded-lg w-full max-w-sm">
          <ReceiptContent sale={sale} profile={profile} />
        </div>
      </div>

      {/* Print-only receipt */}
      <div className="hidden print:block print-receipt">
        <ReceiptContent sale={sale} profile={profile} />
      </div>
    </div>
  )
}

function ReceiptContent({ sale, profile }: { sale: ReceiptSale; profile?: any }) {
  const shop = {
    name: profile?.shopName && !['My Mobile Shop', 'Mobile World'].includes(profile.shopName) ? profile.shopName : SHOP.name,
    address: profile?.address && profile.address !== 'Main Bazaar, Karachi, Pakistan' ? profile.address : SHOP.address,
    phone: profile?.phone && profile.phone !== '0300-1234567' ? profile.phone : SHOP.phone,
    logo: profile?.logo || '/logo.png',
    footer: profile?.receiptFooter || 'Goods once sold are not returnable without receipt.',
  }

  return (
    <div className="p-4 font-mono text-xs w-full max-w-[80mm] box-border overflow-hidden mx-auto">
      {/* Shop Header */}
      <div className="text-center mb-3">
        <img src={shop.logo} alt="Shop logo" className="mx-auto mb-2 max-h-14 max-w-[55mm] object-contain" />
        <p className="font-bold text-base">{shop.name}</p>
        <p>{shop.address}</p>
        <p>Phone: {shop.phone}</p>
      </div>

      <div className="border-t border-b border-dashed border-slate-300 py-2 mb-2 text-center">
        <p className="font-semibold">{sale.saleType === 'INSTALLMENT' ? 'INSTALLMENT INVOICE' : 'SALES INVOICE'}</p>
      </div>

      {/* Invoice Info */}
      <div className="space-y-0.5 mb-2">
        <div className="flex justify-between">
          <span>Invoice:</span>
          <span className="font-semibold">{sale.invoiceNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>Date:</span>
          <span>{sale.date ? formatDateTime(sale.date) : formatDateTime(new Date())}</span>
        </div>
        <div className="flex justify-between">
          <span>Customer:</span>
          <span className="font-semibold">{sale.customerName}</span>
        </div>
        {sale.customerPhone && (
          <div className="flex justify-between">
            <span>Phone:</span>
            <span>{sale.customerPhone}</span>
          </div>
        )}
        {sale.customerCnic && (
          <div className="flex justify-between">
            <span>CNIC:</span>
            <span>{sale.customerCnic}</span>
          </div>
        )}
        {sale.customerAddress && (
          <div className="flex justify-between">
            <span>Address:</span>
            <span className="text-right text-[10px] max-w-[60%]">{sale.customerAddress}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Payment:</span>
          <span>{sale.paymentMethod}</span>
        </div>
      </div>

      {/* Items */}
      <div className="border-t border-dashed border-slate-300 pt-2">
        <div className="flex font-semibold pb-1 border-b border-slate-200">
          <span className="flex-1">Item</span>
          <span className="w-16 text-right">Amount</span>
        </div>
        {sale.items.map((it: any, i: number) => (
          <div key={i} className="py-1">
            <p className="text-[11px]">{it.name || it.itemName}</p>
            {it.imei && <p className="text-[10px] text-slate-600">IMEI: {it.imei}</p>}
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-600">
                {it.quantity > 1 ? `${it.quantity} × ${formatCurrency(it.unitPrice)}` : formatCurrency(it.unitPrice)}
              </span>
              <span>{formatCurrency((it.unitPrice || 0) * (it.quantity || 1))}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="border-t border-dashed border-slate-300 mt-2 pt-2 space-y-0.5">
        {sale.subtotal !== undefined && (
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>{formatCurrency(sale.subtotal)}</span>
          </div>
        )}
        {sale.discount !== undefined && sale.discount > 0 && (
          <div className="flex justify-between">
            <span>Discount:</span>
            <span>-{formatCurrency(sale.discount)}</span>
          </div>
        )}
        {sale.tax !== undefined && sale.tax > 0 && (
          <div className="flex justify-between">
            <span>Tax:</span>
            <span>+{formatCurrency(sale.tax)}</span>
          </div>
        )}
        {sale.serviceCharges !== undefined && sale.serviceCharges > 0 && (
          <div className="flex justify-between">
            <span>Service:</span>
            <span>+{formatCurrency(sale.serviceCharges)}</span>
          </div>
        )}
        {sale.otherCharges !== undefined && sale.otherCharges > 0 && (
          <div className="flex justify-between">
            <span>Other:</span>
            <span>+{formatCurrency(sale.otherCharges)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-sm border-t border-slate-300 pt-1 mt-1">
          <span>TOTAL:</span>
          <span>{formatCurrency(sale.totalAmount)}</span>
        </div>
        <div className="flex justify-between text-emerald-700">
          <span>Paid:</span>
          <span>{formatCurrency(sale.paidAmount)}</span>
        </div>
        {sale.remainingAmount !== undefined && sale.remainingAmount > 0 && (
          <div className="flex justify-between font-semibold text-rose-600">
            <span>Remaining:</span>
            <span>{formatCurrency(sale.remainingAmount)}</span>
          </div>
        )}
      </div>

      {/* Installment details */}
      {sale.installmentData && (
        <div className="border-t border-dashed border-slate-300 mt-2 pt-2 space-y-0.5">
          <p className="font-semibold">Installment Plan:</p>
          <div className="flex justify-between">
            <span>Advance:</span>
            <span>{formatCurrency(sale.installmentData.advancePayment)}</span>
          </div>
          <div className="flex justify-between">
            <span>Per Installment:</span>
            <span>{formatCurrency(sale.installmentData.installmentAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span>Frequency:</span>
            <span>{sale.installmentData.frequency}</span>
          </div>
          <div className="flex justify-between">
            <span>No. of Installments:</span>
            <span>{sale.installmentData.numberOfInstallments}</span>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-dashed border-slate-300 mt-3 pt-2 text-center">
        <p className="text-[10px]">Thank you for shopping with us!</p>
        <p className="text-[10px] text-slate-600">{shop.footer}</p>
        <p className="text-[10px] mt-1">Powered by Mobile Shop ERP</p>
      </div>
    </div>
  )
}
