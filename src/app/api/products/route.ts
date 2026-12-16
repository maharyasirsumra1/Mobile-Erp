import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateSku } from '@/lib/helpers'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const type = searchParams.get('type') // MOBILE or ACCESSORY
  const categoryId = searchParams.get('categoryId')

  const where: Record<string, unknown> = { isActive: true }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { sku: { contains: search } },
      { barcode: { contains: search } },
      { brand: { contains: search } },
      { model: { contains: search } },
    ]
  }
  if (type) where.productType = type
  if (categoryId) where.categoryId = categoryId

  const products = await db.product.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { category: true },
  })

  return NextResponse.json({ products })
}

export async function POST(req: NextRequest) {
  const body = await req.json()

  // Helper: convert empty strings to null for nullable fields
  // (Prisma treats "" as a value, not null — causing FK violations)
  const nullIfEmpty = (v: any) => (v === '' || v === undefined ? null : v)

  const product = await db.product.create({
    data: {
      name: body.name,
      sku: nullIfEmpty(body.sku) || generateSku([body.brand, body.model, body.name, body.color]),
      barcode: nullIfEmpty(body.barcode),
      categoryId: nullIfEmpty(body.categoryId),
      productType: body.productType || 'ACCESSORY',
      brand: nullIfEmpty(body.brand),
      model: nullIfEmpty(body.model),
      variant: nullIfEmpty(body.variant),
      ram: nullIfEmpty(body.ram),
      storage: nullIfEmpty(body.storage),
      color: nullIfEmpty(body.color),
      purchasePrice: Number(body.purchasePrice) || 0,
      landedCost: Number(body.landedCost) || Number(body.purchasePrice) || 0,
      retailPrice: Number(body.retailPrice) || 0,
      wholesalePrice: Number(body.wholesalePrice) || 0,
      minPrice: Number(body.minPrice) || 0,
      installmentPrice: Number(body.installmentPrice) || 0,
      quantity: Number(body.quantity) || 0,
      minStock: Number(body.minStock) || 5,
      unit: body.unit || 'piece',
    },
  })

  if (product.quantity > 0) {
    await db.stockMovement.create({
      data: {
        productId: product.id,
        movementType: 'OPENING',
        quantity: product.quantity,
        previousQty: 0,
        newQty: product.quantity,
        reason: 'Opening stock',
      },
    })
  }

  return NextResponse.json({ product })
}
