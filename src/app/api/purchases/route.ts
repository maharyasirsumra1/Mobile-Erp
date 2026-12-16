import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateImeiList, digitsOnly } from '@/lib/validation'
import { generateSku } from '@/lib/helpers'
import { generateInvoiceNumber } from '@/lib/helpers'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const supplierId = searchParams.get('supplierId')

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [{ invoiceNumber: { contains: search } }, { notes: { contains: search } }]
  }
  if (supplierId) where.supplierId = supplierId

  const purchases = await db.purchase.findMany({
    where,
    orderBy: { date: 'desc' },
    include: {
      supplier: true,
      items: true,
      payments: true,
      _count: { select: { mobiles: true } },
    },
  })

  return NextResponse.json({ purchases })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const {
    supplierId,
    date = new Date(),
    paymentType = 'CASH', // CASH, CREDIT, PARTIAL
    items, // [{productName, brand, model, variant, ram, storage, color, imei1, imei2, serialNumber, ptaStatus, condition, quantity, purchasePrice, additionalCost, repairCost, landedCost, sellingPrice, warrantyMonths, isImeiTracked, productId}]
    tax = 0,
    discount = 0,
    deliveryCharges = 0,
    otherCharges = 0,
    paidAmount = 0,
    paymentMethod = 'CASH',
    accountType = 'CASH',
    notes,
  } = body

  if (!supplierId) {
    return NextResponse.json({ error: 'Supplier is required' }, { status: 400 })
  }
  if (!items || items.length === 0) {
    return NextResponse.json({ error: 'No items in purchase' }, { status: 400 })
  }
  const invalidImei = validateImeiList(items.flatMap((it: any) => [it.imei1, it.imei2, ...String(it.imeiList || '').split(/\s+/)]))
  if (invalidImei) return NextResponse.json({ error: invalidImei }, { status: 400 })
  for (const it of items) { if (it.imei1) it.imei1 = digitsOnly(it.imei1); if (it.imei2) it.imei2 = digitsOnly(it.imei2) }

  // Calculate totals
  const subtotal = items.reduce((sum: number, it: any) => sum + (Number(it.purchasePrice) + Number(it.additionalCost || 0) + Number(it.repairCost || 0)) * Number(it.quantity), 0)
  const totalCost = subtotal + Number(tax) + Number(deliveryCharges) + Number(otherCharges) - Number(discount)

  // Distribute tax, delivery, other charges and discount across item units so
  // landed cost and stock valuation reconcile with the purchase total.
  const totalQuantity = items.reduce((sum: number, it: any) => sum + Math.max(0, Number(it.quantity) || 0), 0)
  const chargesShare = totalQuantity > 0
    ? (Number(tax) + Number(deliveryCharges) + Number(otherCharges) - Number(discount)) / totalQuantity
    : 0

  const lastPurchase = await db.purchase.findFirst({ orderBy: { invoiceNumber: 'desc' } })
  const profile = await db.businessProfile.findUnique({ where: { id: 'default' } })
  const invoiceNumber = generateInvoiceNumber(profile?.invoicePrefixPurchase || 'PUR-', lastPurchase?.invoiceNumber || null)

  const actualPaid = Number(paidAmount)
  const remaining = totalCost - actualPaid

  const purchase = await db.$transaction(async (tx) => {
    const newPurchase = await tx.purchase.create({
      data: {
        invoiceNumber,
        supplierId,
        date: new Date(date),
        paymentType,
        subtotal,
        tax: Number(tax),
        discount: Number(discount),
        deliveryCharges: Number(deliveryCharges),
        otherCharges: Number(otherCharges),
        totalCost,
        paidAmount: actualPaid,
        remainingBalance: remaining,
        notes,
      },
    })

    // Create purchase items + mobiles
    for (const it of items) {
      const itemLandedCost = Number(it.purchasePrice) + Number(it.additionalCost || 0) + Number(it.repairCost || 0) + chargesShare

      const purchaseItem = await tx.purchaseItem.create({
        data: {
          purchaseId: newPurchase.id,
          productId: it.productId || null,
          productName: it.productName,
          brand: it.brand,
          model: it.model,
          variant: it.variant,
          ram: it.ram,
          storage: it.storage,
          color: it.color,
          imei1: it.imei1,
          imei2: it.imei2,
          serialNumber: it.serialNumber,
          ptaStatus: it.ptaStatus || 'PENDING',
          condition: it.condition || 'NEW',
          quantity: Number(it.quantity),
          purchasePrice: Number(it.purchasePrice),
          additionalCost: Number(it.additionalCost || 0),
          repairCost: Number(it.repairCost || 0),
          landedCost: itemLandedCost,
          sellingPrice: Number(it.sellingPrice) || 0,
          warrantyMonths: it.warrantyMonths ? Number(it.warrantyMonths) : null,
        },
      })

      if (it.isImeiTracked && it.imei1) {
        // Create mobile inventory record (one per IMEI)
        let product = it.productId ? await tx.product.findUnique({ where: { id: it.productId } }) : null
        if (!product) {
          product = await tx.product.create({
            data: {
              name: `${it.brand} ${it.model}`,
              sku: generateSku([it.brand, it.model, it.variant, it.color]),
              brand: it.brand,
              model: it.model,
              variant: it.variant,
              ram: it.ram,
              storage: it.storage,
              color: it.color,
              productType: 'MOBILE',
              purchasePrice: Number(it.purchasePrice),
              landedCost: itemLandedCost,
              retailPrice: Number(it.sellingPrice) || Number(it.purchasePrice) * 1.1,
              wholesalePrice: Math.round((Number(it.sellingPrice) || Number(it.purchasePrice) * 1.1) * 0.95),
              minPrice: Math.round(Number(it.purchasePrice) * 1.05),
              installmentPrice: Math.round((Number(it.sellingPrice) || Number(it.purchasePrice) * 1.1) * 1.1),
              quantity: 1,
              minStock: 1,
              unit: 'piece',
            },
          })
        }

        const warrantyStart = new Date()
        const warrantyEnd = it.warrantyMonths ? new Date(warrantyStart.getTime() + Number(it.warrantyMonths) * 30 * 24 * 60 * 60 * 1000) : null

        const mobile = await tx.mobileInventory.create({
          data: {
            productId: product.id,
            brand: it.brand,
            model: it.model,
            variant: it.variant,
            ram: it.ram,
            storage: it.storage,
            color: it.color,
            imei1: it.imei1,
            imei2: it.imei2 || null,
            serialNumber: it.serialNumber || null,
            ptaStatus: it.ptaStatus || 'PENDING',
            condition: it.condition || 'NEW',
            warrantyType: it.warrantyMonths ? 'SUPPLIER' : null,
            warrantyStart: it.warrantyMonths ? warrantyStart : null,
            warrantyEnd,
            warrantyMonths: it.warrantyMonths ? Number(it.warrantyMonths) : null,
            purchasePrice: Number(it.purchasePrice),
            additionalCost: Number(it.additionalCost || 0),
            repairCost: Number(it.repairCost || 0),
            landedCost: itemLandedCost,
            sellingPrice: Number(it.sellingPrice) || 0,
            minSellingPrice: Math.round(Number(it.purchasePrice) * 1.05),
            status: 'AVAILABLE',
            purchaseId: newPurchase.id,
            purchaseItemId: purchaseItem.id,
            supplierId,
            purchaseDate: new Date(date),
          },
        })

        await tx.imeiHistory.create({
          data: {
            mobileId: mobile.id,
            eventType: 'PURCHASED',
            description: `Purchased from supplier - Invoice ${invoiceNumber}`,
            amount: itemLandedCost,
            reference: invoiceNumber,
          },
        })

        if (it.warrantyMonths && warrantyEnd) {
          await tx.warranty.create({
            data: {
              mobileId: mobile.id,
              type: 'SUPPLIER',
              startDate: warrantyStart,
              endDate: warrantyEnd,
              months: Number(it.warrantyMonths),
            },
          })
        }
      } else {
        // Bulk product (accessory or bulk mobile) — increase quantity AND update prices
        if (it.productId) {
          await tx.product.update({
            where: { id: it.productId },
            data: {
              quantity: { increment: Number(it.quantity) },
              // Update prices from the purchase — so POS always shows the latest buy/sell price
              purchasePrice: Number(it.purchasePrice) || undefined,
              landedCost: itemLandedCost,
              retailPrice: Number(it.sellingPrice) || undefined,
            },
          })
        }
        await tx.stockMovement.create({
          data: {
            productId: it.productId,
            movementType: 'PURCHASE',
            quantity: Number(it.quantity),
            reference: invoiceNumber,
          },
        })
      }
    }

    // Update supplier balance — compute actual running balance
    const supplier = await tx.supplier.findUnique({ where: { id: supplierId }, select: { openingBalance: true } })
    const priorSupplierTxns = await tx.supplierTransaction.aggregate({
      where: { supplierId },
      _sum: { amount: true },
    })
    const existingSupplierBalance = (supplier?.openingBalance || 0) + (priorSupplierTxns._sum.amount || 0)
    const balanceAfterPurchase = existingSupplierBalance + totalCost

    await tx.supplierTransaction.create({
      data: {
        supplierId,
        type: 'PURCHASE',
        amount: totalCost,
        balanceAfter: balanceAfterPurchase,
        reference: invoiceNumber,
        description: `Purchase ${invoiceNumber}`,
      },
    })

    // Payment
    if (actualPaid > 0) {
      const balanceAfterPayment = balanceAfterPurchase - actualPaid

      await tx.supplierPayment.create({
        data: {
          supplierId,
          purchaseId: newPurchase.id,
          amount: actualPaid,
          paymentMethod,
          accountType,
          reference: invoiceNumber,
          date: new Date(),
        },
      })
      await tx.supplierTransaction.create({
        data: {
          supplierId,
          type: 'PAYMENT',
          amount: -actualPaid,
          balanceAfter: balanceAfterPayment,
          reference: invoiceNumber,
          description: `Payment for ${invoiceNumber}`,
        },
      })
      // Update cash account
      const cashAccount = await tx.cashAccount.findFirst({ where: { accountType } })
      if (cashAccount) {
        const newBalance = cashAccount.currentBalance - actualPaid
        await tx.cashAccount.update({
          where: { id: cashAccount.id },
          data: { currentBalance: newBalance },
        })
        await tx.cashTransaction.create({
          data: {
            accountId: cashAccount.id,
            type: 'DEBIT',
            amount: actualPaid,
            category: 'PURCHASE',
            reference: invoiceNumber,
            description: `Payment to supplier - ${invoiceNumber}`,
            balanceAfter: newBalance,
          },
        })
      }
    }

    await tx.notification.create({
      data: {
        type: 'PURCHASE_CREATED',
        title: 'Purchase recorded',
        message: `Purchase ${invoiceNumber} recorded for ${totalCost.toFixed(2)}. Stock was updated.`,
        priority: 'INFO',
        referenceId: newPurchase.id,
        referenceType: 'PURCHASE',
      },
    })

    return newPurchase
  })

  return NextResponse.json({ purchase, invoiceNumber })
}
