import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfDayPKT, endOfDayPKT } from '@/lib/datetime'

function parseDate(v: string | null, endOfDay = false) {
  if (!v) return null
  const date = new Date(v.length === 10 ? v + 'T12:00:00+05:00' : v)
  return endOfDay ? endOfDayPKT(date) : startOfDayPKT(date)
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || 'sales'
  const startDate = parseDate(searchParams.get('startDate'))
  const endDate = parseDate(searchParams.get('endDate'), true)

  const dateRange: Record<string, unknown> = {}
  if (startDate && endDate) {
    dateRange.date = { gte: startDate, lte: endDate }
  } else if (startDate) {
    dateRange.date = { gte: startDate }
  }

  if (type === 'sales') {
    const sales = await db.sale.findMany({
      where: startDate || endDate ? { date: dateRange.date as any } : {},
      orderBy: { date: 'desc' },
      include: { customer: true, items: true, installments: true, cashier: true, employee: true },
      take: 500,
    })
    const totalAmount = sales.reduce((a, s) => a + s.totalAmount, 0)
    const totalPaid = sales.reduce((a, s) => a + s.paidAmount, 0)
    const totalProfit = sales.reduce(
      (a, s) => a + s.items.reduce((b, it) => b + (it.total - it.costPrice * it.quantity), 0),
      0
    )
    return NextResponse.json({ sales, summary: { count: sales.length, totalAmount, totalPaid, totalProfit } })
  }

  if (type === 'purchases') {
    const purchases = await db.purchase.findMany({
      where: startDate || endDate ? { date: dateRange.date as any } : {},
      orderBy: { date: 'desc' },
      include: { supplier: true, items: true },
      take: 500,
    })
    const totalCost = purchases.reduce((a, p) => a + p.totalCost, 0)
    const totalPaid = purchases.reduce((a, p) => a + p.paidAmount, 0)
    const totalOutstanding = purchases.reduce((a, p) => a + p.remainingBalance, 0)
    return NextResponse.json({ purchases, summary: { count: purchases.length, totalCost, totalPaid, totalOutstanding } })
  }

  if (type === 'profit-loss') {
    const sales = await db.sale.findMany({
      where: startDate || endDate ? { date: dateRange.date as any } : {},
      include: { items: true },
    })
    const totalSales = sales.reduce((a, s) => a + s.totalAmount, 0)
    const cogs = sales.reduce((a, s) => a + s.items.reduce((b, it) => b + it.costPrice * it.quantity, 0), 0)
    const grossProfit = totalSales - cogs

    const expenses = await db.expense.findMany({
      where: startDate || endDate ? { date: dateRange.date as any } : {},
      include: { category: true },
    })
    const totalExpenses = expenses.reduce((a, e) => a + e.amount, 0)
    const netProfit = grossProfit - totalExpenses

    const expenseByCategory = expenses.reduce((acc, e) => {
      const k = e.category?.name || 'Other'
      acc[k] = (acc[k] || 0) + e.amount
      return acc
    }, {} as Record<string, number>)

    return NextResponse.json({
      totalSales,
      cogs,
      grossProfit,
      totalExpenses,
      netProfit,
      expenseByCategory,
      saleCount: sales.length,
    })
  }

  if (type === 'stock') {
    const mobiles = await db.mobileInventory.findMany({
      include: { product: true, supplier: true },
    })
    const products = await db.product.findMany({
      where: { quantity: { gt: 0 }, isActive: true },
      include: { category: true },
    })
    const availableMobiles = mobiles.filter((m) => m.status === 'AVAILABLE')
    const stockValue = availableMobiles.reduce((a, m) => a + m.landedCost, 0)
    const accessoryValue = products.reduce((a, p) => a + p.landedCost * p.quantity, 0)
    return NextResponse.json({
      mobiles,
      products,
      summary: {
        totalMobiles: mobiles.length,
        available: availableMobiles.length,
        stockValue,
        accessoryValue,
        totalValue: stockValue + accessoryValue,
      },
    })
  }

  if (type === 'installments') {
    const contracts = await db.installmentContract.findMany({
      where: startDate || endDate ? { createdAt: { gte: startDate || undefined, lte: endDate || undefined } } : {},
      include: {
        customer: true,
        schedule: { orderBy: { installmentNumber: 'asc' } },
        payments: { orderBy: { date: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    })
    const totalAmount = contracts.reduce((a, c) => a + c.totalAmount, 0)
    const totalReceived = contracts.reduce((a, c) => a + (c.totalAmount - c.remainingAmount), 0)
    const totalOutstanding = contracts.reduce((a, c) => a + c.remainingAmount, 0)
    const activeCount = contracts.filter((c) => c.status === 'ACTIVE').length

    // Get overdue schedules
    const overdueSchedules = await db.installmentSchedule.findMany({
      where: { dueDate: { lt: new Date() }, status: { in: ['OVERDUE', 'DUE_TODAY', 'UPCOMING', 'PARTIALLY_PAID'] } },
      include: { contract: { include: { customer: true } } },
      orderBy: { dueDate: 'asc' },
    })

    return NextResponse.json({
      contracts,
      overdueSchedules,
      summary: {
        count: contracts.length,
        activeCount,
        totalAmount,
        totalReceived,
        totalOutstanding,
        overdueCount: overdueSchedules.length,
        overdueAmount: overdueSchedules.reduce((a, s) => a + (s.amount - s.paidAmount), 0),
      },
    })
  }

  if (type === 'expenses') {
    const expenses = await db.expense.findMany({
      where: startDate || endDate ? { date: dateRange.date as any } : {},
      include: { category: true, user: true },
      orderBy: { date: 'desc' },
    })
    const total = expenses.reduce((a, e) => a + e.amount, 0)
    const byCategory = expenses.reduce((acc, e) => {
      const k = e.category?.name || 'Other'
      acc[k] = (acc[k] || 0) + e.amount
      return acc
    }, {} as Record<string, number>)
    return NextResponse.json({ expenses, summary: { count: expenses.length, total, byCategory } })
  }

  if (type === 'customers') {
    const customers = await db.customer.findMany({
      include: {
        sales: true,
        installmentContracts: { where: { status: 'ACTIVE' } },
      },
    })
    const data = await Promise.all(
      customers.map(async (c) => {
        const contracts = await db.installmentContract.findMany({
          where: { customerId: c.id, status: 'ACTIVE' },
          select: { remainingAmount: true },
        })
        const outstanding = contracts.reduce((a, b) => a + b.remainingAmount, 0)
        const totalPurchases = c.sales.reduce((a, s) => a + s.totalAmount, 0)
        return {
          id: c.id,
          name: c.name,
          phone: c.phone,
          customerType: c.customerType,
          totalPurchases,
          outstanding,
          salesCount: c.sales.length,
          activeInstallments: c.installmentContracts.length,
        }
      })
    )
    return NextResponse.json({ customers: data })
  }

  if (type === 'suppliers') {
    const suppliers = await db.supplier.findMany({
      include: { purchases: true, payments: true },
    })
    const data = await Promise.all(
      suppliers.map(async (s) => {
        const txnAgg = await db.supplierTransaction.aggregate({
          where: { supplierId: s.id },
          _sum: { amount: true },
        })
        return {
          id: s.id,
          name: s.name,
          companyName: s.companyName,
          phone: s.phone,
          totalPurchases: s.purchases.reduce((a, p) => a + p.totalCost, 0),
          totalPaid: s.payments.reduce((a, p) => a + p.amount, 0),
          outstanding: (txnAgg._sum.amount || 0) + s.openingBalance,
        }
      })
    )
    return NextResponse.json({ suppliers: data })
  }

  if (type === 'daily-closing') {
    const todayStart = startOfDayPKT()
    const todayEnd = endOfDayPKT()

    const todaySales = await db.sale.findMany({
      where: { date: { gte: todayStart, lte: todayEnd } },
    })
    const cashSales = todaySales.filter((s) => s.saleType === 'CASH').reduce((a, s) => a + s.paidAmount, 0)
    const installmentAdvance = todaySales.filter((s) => s.saleType === 'INSTALLMENT').reduce((a, s) => a + s.paidAmount, 0)

    const installmentPayments = await db.installmentPayment.findMany({
      where: { date: { gte: todayStart, lte: todayEnd } },
    })
    const installmentCollections = installmentPayments.reduce((a, p) => a + p.totalPaid, 0)

    const expenses = await db.expense.findMany({ where: { date: { gte: todayStart, lte: todayEnd } } })
    const totalExpenses = expenses.reduce((a, e) => a + e.amount, 0)

    const purchases = await db.purchase.findMany({ where: { date: { gte: todayStart, lte: todayEnd } } })
    const purchasesPaid = purchases.reduce((a, p) => a + p.paidAmount, 0)

    const supplierPayments = await db.supplierPayment.findMany({ where: { date: { gte: todayStart, lte: todayEnd } } })
    const supplierPaid = supplierPayments.reduce((a, p) => a + p.amount, 0)

    const cashAccount = await db.cashAccount.findFirst({ where: { accountType: 'CASH' } })
    const openingCash = cashAccount ? cashAccount.currentBalance - cashSales - installmentCollections + totalExpenses + purchasesPaid + supplierPaid : 0
    const expectedClosing = openingCash + cashSales + installmentCollections - totalExpenses - purchasesPaid - supplierPaid
    const actualClosing = cashAccount?.currentBalance || 0

    return NextResponse.json({
      date: todayStart,
      openingCash,
      cashSales,
      installmentAdvance,
      installmentCollections,
      totalInflow: cashSales + installmentAdvance + installmentCollections,
      purchasesPaid,
      totalExpenses,
      supplierPaid,
      totalOutflow: purchasesPaid + totalExpenses + supplierPaid,
      expectedClosing,
      actualClosing,
      difference: actualClosing - expectedClosing,
      salesCount: todaySales.length,
      transactions: {
        sales: todaySales,
        installmentPayments,
        expenses,
        purchases,
        supplierPayments,
      },
    })
  }

  return NextResponse.json({ error: 'Unknown report type' }, { status: 400 })
}
