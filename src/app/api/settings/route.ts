import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  // First run on a fresh Firestore: create the shop profile, cash
  // accounts and product categories the original installer seed made,
  // so Settings/POS/Cash work instead of showing empty screens.
  let profile = await db.businessProfile.findUnique({ where: { id: 'default' } })
  if (!profile) {
    profile = await db.businessProfile.create({ data: { id: 'default' } })
    for (const acc of [
      { name: 'Cash', accountType: 'CASH' },
      { name: 'Bank', accountType: 'BANK' },
      { name: 'JazzCash', accountType: 'JAZZCASH' },
      { name: 'Easypaisa', accountType: 'EASYPAISA' },
    ]) { try { await db.cashAccount.create({ data: acc }) } catch { /* exists */ } }
    for (const name of ['Smartphones', 'Accessories', 'Smart Watches', 'Audio', 'Chargers']) {
      try { await db.category.create({ data: { name } }) } catch { /* exists */ }
    }
  }
  const categories = await db.category.findMany({ orderBy: { name: 'asc' } })
  const expenseCategories = await db.expenseCategory.findMany({ orderBy: { name: 'asc' } })
  const taxes = await db.tax.findMany({ where: { isActive: true } })
  const additionalCharges = await db.additionalCharge.findMany({ where: { isActive: true } })
  const cashAccounts = await db.cashAccount.findMany({ orderBy: { accountType: 'asc' } })
  return NextResponse.json({ profile, categories, expenseCategories, taxes, additionalCharges, cashAccounts })
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const profile = await db.businessProfile.upsert({
    where: { id: 'default' },
    update: {
      shopName: body.shopName,
      ownerName: body.ownerName,
      address: body.address,
      phone: body.phone,
      whatsapp: body.whatsapp,
      email: body.email,
      logo: body.logo,
      currency: body.currency,
      currencySymbol: body.currencySymbol,
      taxRate: Number(body.taxRate) || 0,
      taxType: body.taxType,
      lateFeeType: body.lateFeeType,
      lateFeeValue: Number(body.lateFeeValue) || 0,
      lateFeeGraceDays: Number(body.lateFeeGraceDays) || 0,
      lowStockLimit: Number(body.lowStockLimit) || 5,
      defaultPaymentMethod: body.defaultPaymentMethod,
      installmentMarkup: Number(body.installmentMarkup) || 0,
      markup3Months: Number(body.markup3Months) || 0,
      markup6Months: Number(body.markup6Months) || 0,
      markup9Months: Number(body.markup9Months) || 0,
      markup12Months: Number(body.markup12Months) || 0,
      markup18Months: Number(body.markup18Months) || 0,
      markup24Months: Number(body.markup24Months) || 0,
      receiptFooter: body.receiptFooter,
      invoicePrefixSale: body.invoicePrefixSale,
      invoicePrefixPurchase: body.invoicePrefixPurchase,
      invoicePrefixInstallment: body.invoicePrefixInstallment,
      invoicePrefixReceipt: body.invoicePrefixReceipt,
      invoicePrefixReturn: body.invoicePrefixReturn,
    },
    create: {
      id: 'default',
      shopName: body.shopName || 'My Mobile Shop',
      ownerName: body.ownerName,
      address: body.address,
      phone: body.phone,
      whatsapp: body.whatsapp,
      email: body.email,
      logo: body.logo,
      currency: body.currency || 'PKR',
      currencySymbol: body.currencySymbol || 'Rs.',
      taxRate: Number(body.taxRate) || 0,
      taxType: body.taxType || 'PERCENTAGE',
      lateFeeType: body.lateFeeType || 'FIXED',
      lateFeeValue: Number(body.lateFeeValue) || 0,
      lateFeeGraceDays: Number(body.lateFeeGraceDays) || 0,
      lowStockLimit: Number(body.lowStockLimit) || 5,
      defaultPaymentMethod: body.defaultPaymentMethod || 'CASH',
      installmentMarkup: Number(body.installmentMarkup) || 0,
      markup3Months: Number(body.markup3Months) || 0,
      markup6Months: Number(body.markup6Months) || 0,
      markup9Months: Number(body.markup9Months) || 0,
      markup12Months: Number(body.markup12Months) || 0,
      markup18Months: Number(body.markup18Months) || 0,
      markup24Months: Number(body.markup24Months) || 0,
      receiptFooter: body.receiptFooter,
      invoicePrefixSale: body.invoicePrefixSale || 'SALE-',
      invoicePrefixPurchase: body.invoicePrefixPurchase || 'PUR-',
      invoicePrefixInstallment: body.invoicePrefixInstallment || 'INS-',
      invoicePrefixReceipt: body.invoicePrefixReceipt || 'REC-',
      invoicePrefixReturn: body.invoicePrefixReturn || 'RET-',
    },
  })
  return NextResponse.json({ profile })
}
