import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { validateFields } from '@/lib/validation'
import { SHOP } from '@/lib/helpers'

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
  // One-time shop identity fix: old seed values become the real shop
  // name / address / phone everywhere (invoice, contract, settings).
  const fix: Record<string, string> = {}
  if (!profile.shopName || ['My Mobile Shop', 'Mobile World'].includes(profile.shopName)) fix.shopName = SHOP.name
  if (!profile.address || profile.address === 'Main Bazaar, Karachi, Pakistan') fix.address = SHOP.address
  if (!profile.phone || profile.phone === '0300-1234567') fix.phone = SHOP.phone
  if (Object.keys(fix).length) {
    try { profile = await db.businessProfile.update({ where: { id: 'default' }, data: fix }) } catch { profile = { ...profile, ...fix } }
  }
  const [categories, expenseCategories, taxes, additionalCharges, cashAccounts] = await Promise.all([
    db.category.findMany({ orderBy: { name: 'asc' } }),
    db.expenseCategory.findMany({ orderBy: { name: 'asc' } }),
    db.tax.findMany({ where: { isActive: true } }),
    db.additionalCharge.findMany({ where: { isActive: true } }),
    db.cashAccount.findMany({ orderBy: { accountType: 'asc' } }),
  ])
  return NextResponse.json({ profile, categories, expenseCategories, taxes, additionalCharges, cashAccounts })
}

export async function PUT(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Only Admin can change settings' }, { status: 403 })
  const body = await req.json()
  const invalid = validateFields(body, { phone: ['phone', 'whatsapp'] })
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })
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
      shopName: body.shopName || SHOP.name,
      ownerName: body.ownerName,
      address: body.address || SHOP.address,
      phone: body.phone || SHOP.phone,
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
