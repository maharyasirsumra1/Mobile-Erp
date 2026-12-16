import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const type = searchParams.get('type')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { phone: { contains: search } },
      { cnic: { contains: search } },
      { email: { contains: search } },
    ]
  }
  if (type) where.customerType = type

  const customers = await db.customer.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { sales: true, installmentContracts: true, payments: true } },
    },
  })

  // Compute outstanding balance for each
  const result = await Promise.all(
    customers.map(async (c) => {
      const contracts = await db.installmentContract.findMany({
        where: { customerId: c.id, status: 'ACTIVE' },
        select: { remainingAmount: true },
      })
      const outstanding = contracts.reduce((a, b) => a + b.remainingAmount, 0) + c.openingBalance
      return { ...c, outstandingBalance: outstanding }
    })
  )

  return NextResponse.json({ customers: result })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const nullIfEmpty = (v: any) => (v === '' || v === undefined ? null : v)
  const customer = await db.customer.create({
    data: {
      name: body.name,
      fatherName: nullIfEmpty(body.fatherName),
      cnic: nullIfEmpty(body.cnic),
      phone: nullIfEmpty(body.phone),
      alternatePhone: nullIfEmpty(body.alternatePhone),
      whatsapp: nullIfEmpty(body.whatsapp),
      email: nullIfEmpty(body.email),
      address: nullIfEmpty(body.address),
      customerType: body.customerType || 'REGULAR',
      openingBalance: Number(body.openingBalance) || 0,
      notes: nullIfEmpty(body.notes),
    },
  })

  if (customer.openingBalance > 0) {
    await db.customerTransaction.create({
      data: {
        customerId: customer.id,
        type: 'OPENING',
        amount: customer.openingBalance,
        balanceAfter: customer.openingBalance,
        description: 'Opening balance',
      },
    })
  }

  return NextResponse.json({ customer })
}
