import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Returns product templates (existing products) so purchases can auto-fill
// Also supports creating new products on the fly
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const productType = searchParams.get('type') // MOBILE or ACCESSORY

  const where: Record<string, unknown> = { isActive: true }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { brand: { contains: search } },
      { model: { contains: search } },
      { sku: { contains: search } },
    ]
  }
  if (productType) where.productType = productType

  // Get distinct brand/model combinations as templates
  const products = await db.product.findMany({
    where,
    orderBy: [{ brand: 'asc' }, { model: 'asc' }],
    take: 50,
    select: {
      id: true,
      name: true,
      brand: true,
      model: true,
      variant: true,
      ram: true,
      storage: true,
      color: true,
      productType: true,
      purchasePrice: true,
      retailPrice: true,
      wholesalePrice: true,
      minPrice: true,
      installmentPrice: true,
      sku: true,
      categoryId: true,
    },
  })

  // Group by brand+model to show unique templates with their variants
  const catalog: Record<string, any> = {}
  for (const p of products) {
    const key = `${p.brand}-${p.model}`
    if (!catalog[key]) {
      catalog[key] = {
        brand: p.brand,
        model: p.model,
        productId: p.id,
        productType: p.productType,
        suggestedPurchasePrice: p.purchasePrice,
        suggestedRetailPrice: p.retailPrice,
        suggestedWholesalePrice: p.wholesalePrice,
        suggestedMinPrice: p.minPrice,
        suggestedInstallmentPrice: p.installmentPrice,
        categoryId: p.categoryId,
        variants: [],
      }
    }
    if (p.variant || p.color || p.ram || p.storage) {
      catalog[key].variants.push({
        variant: p.variant,
        color: p.color,
        ram: p.ram,
        storage: p.storage,
        productId: p.id,
        sku: p.sku,
      })
    }
  }

  return NextResponse.json({ catalog: Object.values(catalog), products })
}

export async function POST(req: NextRequest) {
  // Create a new product template
  const body = await req.json()
  const product = await db.product.create({
    data: {
      name: body.name,
      brand: body.brand,
      model: body.model,
      variant: body.variant,
      ram: body.ram,
      storage: body.storage,
      color: body.color,
      productType: body.productType || 'MOBILE',
      purchasePrice: Number(body.purchasePrice) || 0,
      retailPrice: Number(body.retailPrice) || 0,
      wholesalePrice: Number(body.wholesalePrice) || 0,
      minPrice: Number(body.minPrice) || 0,
      installmentPrice: Number(body.installmentPrice) || 0,
      quantity: 0,
      minStock: 1,
    },
  })
  return NextResponse.json({ product })
}
