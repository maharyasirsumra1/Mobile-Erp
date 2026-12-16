import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList } from '@/lib/validation'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      sales: {
        orderBy: { date: 'desc' },
        include: { items: true },
      },
      installmentContracts: {
        orderBy: { createdAt: 'desc' },
        include: { schedule: { orderBy: { installmentNumber: 'asc' } }, payments: { orderBy: { date: 'desc' } } },
      },
      payments: { orderBy: { date: 'desc' } },
      transactions: { orderBy: { date: 'desc' }, take: 50 },
      mobiles: true,
    },
  })
  if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const contracts = await db.installmentContract.findMany({
    where: { customerId: id, status: 'ACTIVE' },
    select: { remainingAmount: true },
  })
  const outstanding = contracts.reduce((a, b) => a + b.remainingAmount, 0) + customer.openingBalance

  return NextResponse.json({ customer: { ...customer, outstandingBalance: outstanding } })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const invalid = validateFields(body, { phone: ['phone', 'alternatePhone', 'whatsapp'], cnic: ['cnic'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
  const customer = await db.customer.update({
    where: { id },
    data: {
      name: body.name,
      fatherName: body.fatherName,
      cnic: body.cnic,
      phone: body.phone,
      alternatePhone: body.alternatePhone,
      whatsapp: body.whatsapp,
      email: body.email,
      address: body.address,
      customerType: body.customerType,
      notes: body.notes,
    },
  })
  return NextResponse.json({ customer })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const salesCount = await db.sale.count({ where: { customerId: id } })
  if (salesCount > 0) {
    return NextResponse.json({ error: 'Cannot delete customer with sales records' }, { status: 400 })
  }
  await db.customer.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
