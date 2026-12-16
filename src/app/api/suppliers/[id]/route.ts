import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList } from '@/lib/validation'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supplier = await db.supplier.findUnique({
    where: { id },
    include: {
      purchases: { orderBy: { date: 'desc' }, include: { items: true } },
      payments: { orderBy: { date: 'desc' } },
      transactions: { orderBy: { date: 'desc' }, take: 50 },
    },
  })
  if (!supplier) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const txnAgg = await db.supplierTransaction.aggregate({
    where: { supplierId: id },
    _sum: { amount: true },
  })
  const outstanding = (txnAgg._sum.amount || 0) + supplier.openingBalance
  return NextResponse.json({ supplier: { ...supplier, outstandingBalance: outstanding } })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const invalid = validateFields(body, { phone: ['phone', 'whatsapp'], cnic: ['cnic'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
  const supplier = await db.supplier.update({
    where: { id },
    data: {
      name: body.name,
      companyName: body.companyName,
      phone: body.phone,
      whatsapp: body.whatsapp,
      email: body.email,
      address: body.address,
      cnic: body.cnic,
      notes: body.notes,
    },
  })
  return NextResponse.json({ supplier })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const purchasesCount = await db.purchase.count({ where: { supplierId: id } })
  if (purchasesCount > 0) {
    return NextResponse.json({ error: 'Cannot delete supplier with purchase records' }, { status: 400 })
  }
  await db.supplier.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
