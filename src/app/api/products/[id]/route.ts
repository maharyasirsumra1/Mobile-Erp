import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateSku } from '@/lib/helpers'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await db.product.findUnique({
    where: { id },
    include: { category: true, stockMovements: { orderBy: { date: 'desc' }, take: 20 } },
  })
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ product })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const old = await db.product.findUnique({ where: { id } })

  // Helper: convert empty strings to null for nullable fields
  const nullIfEmpty = (v: any) => (v === '' || v === undefined ? null : v)

  const product = await db.product.update({
    where: { id },
    data: {
      name: body.name,
      sku: nullIfEmpty(body.sku) || generateSku([body.brand, body.model, body.name, body.color]),
      barcode: nullIfEmpty(body.barcode),
      categoryId: nullIfEmpty(body.categoryId),
      brand: nullIfEmpty(body.brand),
      model: nullIfEmpty(body.model),
      variant: nullIfEmpty(body.variant),
      ram: nullIfEmpty(body.ram),
      storage: nullIfEmpty(body.storage),
      color: nullIfEmpty(body.color),
      purchasePrice: Number(body.purchasePrice) || 0,
      landedCost: Number(body.landedCost) || 0,
      retailPrice: Number(body.retailPrice) || 0,
      wholesalePrice: Number(body.wholesalePrice) || 0,
      minPrice: Number(body.minPrice) || 0,
      installmentPrice: Number(body.installmentPrice) || 0,
      minStock: Number(body.minStock) || 5,
      unit: body.unit || 'piece',
      isActive: body.isActive ?? true,
    },
  })
  if (old && body.quantity !== undefined && Number(body.quantity) !== old.quantity) {
    const diff = Number(body.quantity) - old.quantity
    await db.stockMovement.create({
      data: {
        productId: id,
        movementType: 'ADJUSTMENT',
        quantity: diff,
        previousQty: old.quantity,
        newQty: Number(body.quantity),
        reason: body.adjustmentReason || 'Manual adjustment',
      },
    })
    await db.product.update({ where: { id }, data: { quantity: Number(body.quantity) } })
  }
  return NextResponse.json({ product })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.product.update({ where: { id }, data: { isActive: false } })
  return NextResponse.json({ ok: true })
}
