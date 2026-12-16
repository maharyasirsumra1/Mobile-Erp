import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateFields, validateImeiList } from '@/lib/validation'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const status = searchParams.get('status')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { imei1: { contains: search } },
      { imei2: { contains: search } },
      { brand: { contains: search } },
      { model: { contains: search } },
      { serialNumber: { contains: search } },
    ]
  }
  if (status) where.status = status

  const mobiles = await db.mobileInventory.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      product: true,
      supplier: true,
      purchase: true,
      customer: true,
      installmentContracts: true,
    },
  })

  // Build aggregate stock summary by brand+model
  const stockSummary: Record<string, any> = {}
  for (const m of mobiles) {
    const key = `${m.brand}-${m.model}`
    if (!stockSummary[key]) {
      stockSummary[key] = {
        brand: m.brand,
        model: m.model,
        variant: m.variant,
        totalUnits: 0,
        availableUnits: 0,
        soldUnits: 0,
        installmentUnits: 0,
        damagedUnits: 0,
        avgLandedCost: 0,
        avgSellingPrice: 0,
        imeis: [] as string[],
      }
    }
    stockSummary[key].totalUnits++
    if (m.status === 'AVAILABLE') stockSummary[key].availableUnits++
    if (m.status === 'SOLD') stockSummary[key].soldUnits++
    if (m.status === 'INSTALLMENT') stockSummary[key].installmentUnits++
    if (m.status === 'DAMAGED') stockSummary[key].damagedUnits++
    stockSummary[key].avgLandedCost += m.landedCost
    stockSummary[key].avgSellingPrice += m.sellingPrice
    if (m.imei1) stockSummary[key].imeis.push(m.imei1)
  }

  // Calculate averages
  for (const key of Object.keys(stockSummary)) {
    const s = stockSummary[key]
    s.avgLandedCost = s.totalUnits > 0 ? s.avgLandedCost / s.totalUnits : 0
    s.avgSellingPrice = s.totalUnits > 0 ? s.avgSellingPrice / s.totalUnits : 0
    s.stockValue = s.avgLandedCost * s.availableUnits
  }

  // Also get ALL products (mobiles + accessories) for combined stock view
  const bulkMobiles = await db.product.findMany({
    where: { isActive: true },
    select: {
      id: true, name: true, brand: true, model: true, variant: true,
      quantity: true, landedCost: true, retailPrice: true, purchasePrice: true,
      color: true, productType: true, minStock: true, sku: true, categoryId: true,
      category: true,
    },
  })

  return NextResponse.json({ mobiles, stockSummary: Object.values(stockSummary), bulkMobiles })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const invalid = validateFields(body, { imei: ['imei1', 'imei2'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
  const nullIfEmpty = (v: any) => (v === '' || v === undefined ? null : v)
  const mobile = await db.mobileInventory.create({
    data: {
      productId: nullIfEmpty(body.productId),
      brand: body.brand,
      model: body.model,
      variant: nullIfEmpty(body.variant),
      ram: nullIfEmpty(body.ram),
      storage: nullIfEmpty(body.storage),
      color: nullIfEmpty(body.color),
      imei1: nullIfEmpty(body.imei1),
      imei2: nullIfEmpty(body.imei2),
      serialNumber: nullIfEmpty(body.serialNumber),
      ptaStatus: body.ptaStatus || 'PENDING',
      condition: body.condition || 'NEW',
      conditionGrade: nullIfEmpty(body.conditionGrade),
      warrantyType: nullIfEmpty(body.warrantyType),
      warrantyStart: body.warrantyStart ? new Date(body.warrantyStart) : null,
      warrantyMonths: body.warrantyMonths ? Number(body.warrantyMonths) : null,
      batteryHealth: nullIfEmpty(body.batteryHealth),
      previousOwner: nullIfEmpty(body.previousOwner),
      purchaseSource: nullIfEmpty(body.purchaseSource),
      purchasePrice: Number(body.purchasePrice) || 0,
      additionalCost: Number(body.additionalCost) || 0,
      repairCost: Number(body.repairCost) || 0,
      landedCost: Number(body.landedCost) || Number(body.purchasePrice) || 0,
      sellingPrice: Number(body.sellingPrice) || 0,
      minSellingPrice: Number(body.minSellingPrice) || 0,
      status: body.status || 'AVAILABLE',
      location: nullIfEmpty(body.location),
      notes: nullIfEmpty(body.notes),
      supplierId: nullIfEmpty(body.supplierId),
      purchaseId: nullIfEmpty(body.purchaseId),
      purchaseDate: body.purchaseDate ? new Date(body.purchaseDate) : new Date(),
    },
  })

  await db.imeiHistory.create({
    data: {
      mobileId: mobile.id,
      eventType: 'RECEIVED',
      description: 'Mobile added to stock',
      amount: mobile.landedCost,
    },
  })

  return NextResponse.json({ mobile })
}
