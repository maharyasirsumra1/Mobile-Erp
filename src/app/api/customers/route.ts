import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList } from '@/lib/validation'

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

  const contracts = await db.installmentContract.findMany({
    where: { status: 'ACTIVE' },
    select: { customerId: true, remainingAmount: true },
  })
  const byCustomer = new Map<string, number>()
  for (const ct of contracts) byCustomer.set(ct.customerId, (byCustomer.get(ct.customerId) || 0) + ct.remainingAmount)
  const result = customers.map((c) => ({ ...c, outstandingBalance: (byCustomer.get(c.id) || 0) + c.openingBalance }))

  return NextResponse.json({ customers: result })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const invalid = validateFields(body, { phone: ['phone', 'alternatePhone', 'whatsapp'], cnic: ['cnic'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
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
