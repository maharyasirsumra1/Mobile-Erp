import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList } from '@/lib/validation'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { phone: { contains: search } },
      { companyName: { contains: search } },
      { cnic: { contains: search } },
    ]
  }

  const suppliers = await db.supplier.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { purchases: true, payments: true } },
    },
  })

  const [txns, purchases, payments] = await Promise.all([
    db.supplierTransaction.findMany({ select: { supplierId: true, amount: true } }),
    db.purchase.findMany({ select: { supplierId: true, totalCost: true } }),
    db.supplierPayment.findMany({ select: { supplierId: true, amount: true } }),
  ])
  const sumBy = (rows: any[], key: string) => {
    const m = new Map<string, number>()
    for (const r of rows) m.set(r.supplierId, (m.get(r.supplierId) || 0) + (r[key] || 0))
    return m
  }
  const txnBy = sumBy(txns, 'amount'), purBy = sumBy(purchases, 'totalCost'), payBy = sumBy(payments, 'amount')
  const result = suppliers.map((sup) => ({
    ...sup,
    outstandingBalance: (txnBy.get(sup.id) || 0) + sup.openingBalance,
    totalPurchases: purBy.get(sup.id) || 0,
    totalPaid: payBy.get(sup.id) || 0,
  }))

  return NextResponse.json({ suppliers: result })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const invalid = validateFields(body, { phone: ['phone', 'whatsapp'], cnic: ['cnic'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
  const nullIfEmpty = (v: any) => (v === '' || v === undefined ? null : v)
  const supplier = await db.supplier.create({
    data: {
      name: body.name,
      companyName: nullIfEmpty(body.companyName),
      phone: nullIfEmpty(body.phone),
      whatsapp: nullIfEmpty(body.whatsapp),
      email: nullIfEmpty(body.email),
      address: nullIfEmpty(body.address),
      cnic: nullIfEmpty(body.cnic),
      openingBalance: Number(body.openingBalance) || 0,
      notes: nullIfEmpty(body.notes),
    },
  })

  if (supplier.openingBalance > 0) {
    await db.supplierTransaction.create({
      data: {
        supplierId: supplier.id,
        type: 'OPENING',
        amount: supplier.openingBalance,
        balanceAfter: supplier.openingBalance,
        description: 'Opening balance',
      },
    })
  }

  return NextResponse.json({ supplier })
}
