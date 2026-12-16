import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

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

  const result = await Promise.all(
    suppliers.map(async (s) => {
      const txnAgg = await db.supplierTransaction.aggregate({
        where: { supplierId: s.id },
        _sum: { amount: true },
      })
      const outstanding = (txnAgg._sum.amount || 0) + s.openingBalance
      const purchasesAgg = await db.purchase.aggregate({
        where: { supplierId: s.id },
        _sum: { totalCost: true },
      })
      const paymentsAgg = await db.supplierPayment.aggregate({
        where: { supplierId: s.id },
        _sum: { amount: true },
      })
      return {
        ...s,
        outstandingBalance: outstanding,
        totalPurchases: purchasesAgg._sum.totalCost || 0,
        totalPaid: paymentsAgg._sum.amount || 0,
      }
    })
  )

  return NextResponse.json({ suppliers: result })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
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
