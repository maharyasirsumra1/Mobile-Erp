import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList } from '@/lib/validation'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const mobile = await db.mobileInventory.findUnique({
    where: { id },
    include: {
      product: true,
      supplier: true,
      purchase: { include: { supplier: true, items: true } },
      customer: true,
      sale: { include: { items: true, customer: true } },
      installmentContracts: { include: { customer: true, schedule: true, payments: true } },
      imeiHistory: { orderBy: { createdAt: 'asc' } },
      warranties: true,
    },
  })
  if (!mobile) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ mobile })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const invalid = validateFields(body, { imei: ['imei1', 'imei2'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
  const old = await db.mobileInventory.findUnique({ where: { id } })

  const mobile = await db.mobileInventory.update({
    where: { id },
    data: {
      brand: body.brand,
      model: body.model,
      variant: body.variant,
      ram: body.ram,
      storage: body.storage,
      color: body.color,
      imei2: body.imei2,
      serialNumber: body.serialNumber,
      ptaStatus: body.ptaStatus,
      condition: body.condition,
      conditionGrade: body.conditionGrade,
      warrantyType: body.warrantyType,
      warrantyMonths: body.warrantyMonths,
      sellingPrice: Number(body.sellingPrice) || 0,
      minSellingPrice: Number(body.minSellingPrice) || 0,
      location: body.location,
      notes: body.notes,
      status: body.status || old?.status,
    },
  })

  if (old && body.status && body.status !== old.status) {
    await db.imeiHistory.create({
      data: {
        mobileId: id,
        eventType: 'STATUS_CHANGED',
        description: `Status changed from ${old.status} to ${body.status}`,
        reference: body.statusReason,
      },
    })
  }

  return NextResponse.json({ mobile })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const mobile = await db.mobileInventory.findUnique({ where: { id } })
  if (mobile && mobile.status !== 'AVAILABLE') {
    return NextResponse.json({ error: 'Cannot delete mobile that is not available' }, { status: 400 })
  }
  await db.mobileInventory.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
