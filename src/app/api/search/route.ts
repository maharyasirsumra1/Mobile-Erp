import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') || ''
  if (!q || q.length < 2) {
    return NextResponse.json({ results: [] })
  }

  const [mobiles, customers, suppliers, sales, products, contracts] = await Promise.all([
    db.mobileInventory.findMany({
      where: { OR: [{ imei1: { contains: q } }, { imei2: { contains: q } }, { brand: { contains: q } }, { model: { contains: q } }] },
      take: 5,
      select: { id: true, imei1: true, brand: true, model: true, status: true, sellingPrice: true },
    }),
    db.customer.findMany({
      where: { OR: [{ name: { contains: q } }, { phone: { contains: q } }, { cnic: { contains: q } }] },
      take: 5,
      select: { id: true, name: true, phone: true, customerType: true },
    }),
    db.supplier.findMany({
      where: { OR: [{ name: { contains: q } }, { phone: { contains: q } }, { companyName: { contains: q } }] },
      take: 5,
      select: { id: true, name: true, phone: true, companyName: true },
    }),
    db.sale.findMany({
      where: { OR: [{ invoiceNumber: { contains: q } }, { customerName: { contains: q } }, { customerPhone: { contains: q } }] },
      take: 5,
      select: { id: true, invoiceNumber: true, customerName: true, totalAmount: true, date: true },
    }),
    db.product.findMany({
      where: { OR: [{ name: { contains: q } }, { sku: { contains: q } }, { barcode: { contains: q } }] },
      take: 5,
      select: { id: true, name: true, sku: true, retailPrice: true, quantity: true },
    }),
    db.installmentContract.findMany({
      where: { OR: [{ contractNumber: { contains: q } }] },
      take: 5,
      select: { id: true, contractNumber: true, mobileName: true, remainingAmount: true },
    }),
  ])

  const results = [
    ...mobiles.map((m) => ({ type: 'mobile', id: m.id, title: `${m.brand} ${m.model}`, subtitle: `IMEI: ${m.imei1}`, meta: m.status, value: m.sellingPrice })),
    ...customers.map((c) => ({ type: 'customer', id: c.id, title: c.name, subtitle: c.phone, meta: c.customerType })),
    ...suppliers.map((s) => ({ type: 'supplier', id: s.id, title: s.name, subtitle: s.companyName || s.phone, meta: 'Supplier' })),
    ...sales.map((s) => ({ type: 'sale', id: s.id, title: s.invoiceNumber, subtitle: s.customerName, meta: 'Sale', value: s.totalAmount })),
    ...products.map((p) => ({ type: 'product', id: p.id, title: p.name, subtitle: p.sku, meta: `Stock: ${p.quantity}`, value: p.retailPrice })),
    ...contracts.map((c) => ({ type: 'installment', id: c.id, title: c.contractNumber, subtitle: c.mobileName, meta: 'Installment', value: c.remainingAmount })),
  ]

  return NextResponse.json({ results })
}
