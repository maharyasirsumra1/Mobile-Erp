import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0,0,0,0); return x }
function endOfDay(d: Date) { const x = new Date(d); x.setHours(23,59,59,999); return x }
function startOfWeek(d: Date) { const x = startOfDay(d); x.setDate(x.getDate()-x.getDay()); return x }
function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1) }

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const period = searchParams.get('period') || 'today'

    const now = new Date()
    const todayStart = startOfDay(now)
    const todayEnd = endOfDay(now)
    const weekStart = startOfWeek(now)
    const monthStart = startOfMonth(now)

    // Period date range
    let periodStart: Date | undefined
    let periodEnd: Date | undefined
    if (period === 'today') { periodStart = todayStart; periodEnd = todayEnd }
    else if (period === 'week') { periodStart = weekStart; periodEnd = undefined }
    else if (period === 'month') { periodStart = monthStart; periodEnd = undefined }

    const pDateWhere = periodStart ? { gte: periodStart, ...(periodEnd ? { lte: periodEnd } : {}) } : undefined

    // 7 days for daily chart
    const sevenDaysAgo = startOfDay(new Date(now.getTime() - 6 * 86400000))

    // Parallel DB execution with minimal field selection for ultra-fast speed & low memory footprint
    const [
      periodSalesAgg,
      periodSaleItems,
      periodPurchasesAgg,
      periodExpensesAgg,
      todaySalesAgg,
      todayCashSales,
      todayInstallmentSales,
      todaySaleItems,
      todayPurchasesAgg,
      todayExpensesAgg,
      weekSalesAgg,
      weekSaleItems,
      weekExpensesAgg,
      monthSalesAgg,
      monthSaleItems,
      monthExpensesAgg,
      totalMobiles,
      availableMobiles,
      soldMobiles,
      installmentMobiles,
      reservedMobiles,
      returnedMobiles,
      damagedMobiles,
      stockValueAgg,
      accessoryStock,
      lowStockProducts,
      installmentContracts,
      allSuppliers,
      supplierTxnsAgg,
      cashAccounts,
      dueToday,
      dueTomorrowCount,
      dueThisWeekCount,
      overdueInstallments,
      completedInstallments,
      totalCustomers,
      totalSuppliers,
      activeEmployees,
      totalSalesInvoices,
      totalPurchaseInvoices,
      recentSales,
      unreadNotifications,
      recentNotifications,
      last7DaysSales,
      last7DaysExpenses,
    ] = await Promise.all([
      db.sale.aggregate({
        where: { ...(pDateWhere ? { date: pDateWhere } : {}), status: { in: ['COMPLETED','PARTIAL_RETURN'] } },
        _sum: { totalAmount: true }, _count: true,
      }),
      db.saleItem.findMany({
        where: { sale: { ...(pDateWhere ? { date: pDateWhere } : {}), status: { in: ['COMPLETED','PARTIAL_RETURN'] } } },
        select: { total: true, costPrice: true, quantity: true },
      }),
      db.purchase.aggregate({
        where: pDateWhere ? { date: pDateWhere } : {},
        _sum: { totalCost: true }, _count: true,
      }),
      db.expense.aggregate({
        where: pDateWhere ? { date: pDateWhere } : {},
        _sum: { amount: true },
      }),
      db.sale.aggregate({
        where: { date: { gte: todayStart, lte: todayEnd }, status: { in: ['COMPLETED','PARTIAL_RETURN'] } },
        _sum: { totalAmount: true }, _count: true,
      }),
      db.sale.aggregate({
        where: { date: { gte: todayStart, lte: todayEnd }, saleType: 'CASH', status: { in: ['COMPLETED','PARTIAL_RETURN'] } },
        _sum: { totalAmount: true },
      }),
      db.sale.aggregate({
        where: { date: { gte: todayStart, lte: todayEnd }, saleType: 'INSTALLMENT', status: { in: ['COMPLETED','PARTIAL_RETURN'] } },
        _sum: { totalAmount: true },
      }),
      db.saleItem.findMany({
        where: { sale: { date: { gte: todayStart, lte: todayEnd }, status: { in: ['COMPLETED','PARTIAL_RETURN'] } } },
        select: { total: true, costPrice: true, quantity: true },
      }),
      db.purchase.aggregate({
        where: { date: { gte: todayStart, lte: todayEnd } }, _sum: { totalCost: true }, _count: true,
      }),
      db.expense.aggregate({ where: { date: { gte: todayStart, lte: todayEnd } }, _sum: { amount: true } }),
      db.sale.aggregate({
        where: { date: { gte: weekStart }, status: { in: ['COMPLETED','PARTIAL_RETURN'] } }, _sum: { totalAmount: true },
      }),
      db.saleItem.findMany({
        where: { sale: { date: { gte: weekStart }, status: { in: ['COMPLETED','PARTIAL_RETURN'] } } },
        select: { total: true, costPrice: true, quantity: true },
      }),
      db.expense.aggregate({ where: { date: { gte: weekStart } }, _sum: { amount: true } }),
      db.sale.aggregate({
        where: { date: { gte: monthStart }, status: { in: ['COMPLETED','PARTIAL_RETURN'] } }, _sum: { totalAmount: true },
      }),
      db.saleItem.findMany({
        where: { sale: { date: { gte: monthStart }, status: { in: ['COMPLETED','PARTIAL_RETURN'] } } },
        select: { total: true, costPrice: true, quantity: true },
      }),
      db.expense.aggregate({ where: { date: { gte: monthStart } }, _sum: { amount: true } }),
      db.mobileInventory.count(),
      db.mobileInventory.count({ where: { status: 'AVAILABLE' } }),
      db.mobileInventory.count({ where: { status: 'SOLD' } }),
      db.mobileInventory.count({ where: { status: 'INSTALLMENT' } }),
      db.mobileInventory.count({ where: { status: 'RESERVED' } }),
      db.mobileInventory.count({ where: { status: 'RETURNED' } }),
      db.mobileInventory.count({ where: { status: 'DAMAGED' } }),
      db.mobileInventory.aggregate({ where: { status: { in: ['AVAILABLE','RESERVED'] } }, _sum: { landedCost: true } }),
      db.product.aggregate({ where: { productType: 'ACCESSORY' }, _sum: { quantity: true }, _count: true }),
      db.product.findMany({ where: { isActive: true }, select: { id: true, name: true, brand: true, model: true, quantity: true, minStock: true }, take: 20 }),
      db.installmentContract.findMany({ where: { status: 'ACTIVE' }, select: { remainingAmount: true } }),
      db.supplier.findMany({ select: { id: true, openingBalance: true } }),
      db.supplierTransaction.groupBy({ by: ['supplierId'], _sum: { amount: true } }),
      db.cashAccount.findMany({ select: { accountType: true, currentBalance: true } }),
      db.installmentSchedule.findMany({
        where: { dueDate: { gte: todayStart, lte: todayEnd }, status: { in: ['DUE_TODAY','UPCOMING','PARTIALLY_PAID','OVERDUE'] } },
        select: { amount: true, paidAmount: true },
      }),
      db.installmentSchedule.count({
        where: { dueDate: { gte: new Date(todayStart.getTime()+86400000), lte: new Date(todayEnd.getTime()+86400000) }, status: { in: ['UPCOMING','DUE_SOON','PARTIALLY_PAID','OVERDUE'] } },
      }),
      db.installmentSchedule.count({
        where: { dueDate: { gte: weekStart, lte: new Date(weekStart.getTime()+7*86400000) }, status: { in: ['UPCOMING','DUE_TODAY','DUE_SOON','PARTIALLY_PAID','OVERDUE'] } },
      }),
      db.installmentSchedule.findMany({
        where: { dueDate: { lt: todayStart }, status: { in: ['OVERDUE','DUE_TODAY','UPCOMING','PARTIALLY_PAID'] } },
        select: { amount: true, paidAmount: true },
      }),
      db.installmentSchedule.count({ where: { status: 'PAID' } }),
      db.customer.count(),
      db.supplier.count(),
      db.employee.count({ where: { status: 'ACTIVE' } }),
      db.sale.count(),
      db.purchase.count(),
      db.sale.findMany({ orderBy: { date: 'desc' }, take: 5, select: { id: true, invoiceNumber: true, customerName: true, date: true, totalAmount: true, saleType: true } }),
      db.notification.count({ where: { isRead: false } }),
      db.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      db.sale.findMany({
        where: { date: { gte: sevenDaysAgo }, status: { in: ['COMPLETED','PARTIAL_RETURN'] } },
        select: { date: true, totalAmount: true },
      }),
      db.expense.findMany({
        where: { date: { gte: sevenDaysAgo } },
        select: { date: true, amount: true },
      }),
    ])

    const periodGrossProfit = periodSaleItems.reduce((a,it) => a + (it.total - (it.costPrice || 0) * (it.quantity || 1)), 0)
    const periodNetProfit = periodGrossProfit - (periodExpensesAgg._sum.amount || 0)

    const todayGrossProfit = todaySaleItems.reduce((a,it) => a + (it.total - (it.costPrice || 0) * (it.quantity || 1)), 0)
    const todayNetProfit = todayGrossProfit - (todayExpensesAgg._sum.amount || 0)

    const weekGrossProfit = weekSaleItems.reduce((a,it) => a + (it.total - (it.costPrice || 0) * (it.quantity || 1)), 0)
    const weekNetProfit = weekGrossProfit - (weekExpensesAgg._sum.amount || 0)

    const monthGrossProfit = monthSaleItems.reduce((a,it) => a + (it.total - (it.costPrice || 0) * (it.quantity || 1)), 0)
    const monthNetProfit = monthGrossProfit - (monthExpensesAgg._sum.amount || 0)

    const stockValue = stockValueAgg._sum.landedCost || 0
    const filteredLowStock = lowStockProducts.filter(p => p.quantity <= p.minStock).sort((a,b) => a.quantity - b.quantity)

    const totalReceivables = installmentContracts.reduce((a,c) => a + c.remainingAmount, 0)

    const txnMap = new Map<string, number>()
    for (const t of supplierTxnsAgg) {
      if (t.supplierId) txnMap.set(t.supplierId, t._sum.amount || 0)
    }
    let supplierPayables = 0
    for (const s of allSuppliers) {
      const balance = s.openingBalance + (txnMap.get(s.id) || 0)
      if (balance > 0) supplierPayables += balance
    }

    const cashInHand = cashAccounts.filter(a => a.accountType === 'CASH').reduce((a,x) => a + x.currentBalance, 0)
    const bankBalance = cashAccounts.filter(a => a.accountType === 'BANK').reduce((a,x) => a + x.currentBalance, 0)

    const stockDistribution = [
      { name: 'Available', value: availableMobiles, color: '#10b981' },
      { name: 'Sold', value: soldMobiles, color: '#3b82f6' },
      { name: 'Installment', value: installmentMobiles, color: '#a855f7' },
      { name: 'Reserved', value: reservedMobiles, color: '#eab308' },
      { name: 'Returned', value: returnedMobiles, color: '#f97316' },
      { name: 'Damaged', value: damagedMobiles, color: '#ef4444' },
    ]

    // Top brands/customers/suppliers
    const [topBrands, topCustomersRaw, topSuppliersRaw] = await Promise.all([
      db.saleItem.groupBy({
        by: ['itemName'], where: { sale: { status: { in: ['COMPLETED','PARTIAL_RETURN'] } } },
        _sum: { total: true, quantity: true }, orderBy: { _sum: { total: 'desc' } }, take: 5,
      }),
      db.sale.groupBy({
        by: ['customerId','customerName'], _sum: { totalAmount: true }, orderBy: { _sum: { totalAmount: 'desc' } }, take: 5,
      }),
      db.purchase.groupBy({
        by: ['supplierId'], _sum: { totalCost: true }, orderBy: { _sum: { totalCost: 'desc' } }, take: 5,
      }),
    ])

    const supplierIds = topSuppliersRaw.map(s => s.supplierId).filter(Boolean) as string[]
    const suppliersInfo = supplierIds.length > 0 ? await db.supplier.findMany({ where: { id: { in: supplierIds } }, select: { id: true, name: true } }) : []
    const topSuppliers = topSuppliersRaw.map(s => ({ name: suppliersInfo.find(si => si.id === s.supplierId)?.name || 'Unknown', total: s._sum.totalCost || 0 }))

    // Build last 7 days chart array
    const dailyChartData: any[] = []
    for (let i = 6; i >= 0; i--) {
      const dayDate = new Date(now.getTime() - i * 86400000)
      const dayStr = dayDate.toLocaleDateString('en-PK', { weekday: 'short' })
      const dayStart = startOfDay(dayDate)
      const dayEnd = endOfDay(dayDate)

      const daySalesTotal = last7DaysSales
        .filter(s => s.date >= dayStart && s.date <= dayEnd)
        .reduce((sum, s) => sum + s.totalAmount, 0)
      const dayExpTotal = last7DaysExpenses
        .filter(e => e.date >= dayStart && e.date <= dayEnd)
        .reduce((sum, e) => sum + e.amount, 0)

      dailyChartData.push({ label: dayStr, sales: daySalesTotal, expenses: dayExpTotal })
    }

    // Additional data: Employee of month & Stock valuation
    const [employeeOfMonth, stockValuationByModel, lowStockByModel] = await Promise.all([
      getEmployeeOfMonth(),
      getStockValuationByModel(),
      getLowStockByModel(),
    ])

    return NextResponse.json({
      financial: {
        periodSales: periodSalesAgg._sum.totalAmount || 0,
        periodSalesCount: periodSalesAgg._count,
        periodPurchases: periodPurchasesAgg._sum.totalCost || 0,
        periodGrossProfit,
        periodExpenses: periodExpensesAgg._sum.amount || 0,
        periodNetProfit,
        todaySales: todaySalesAgg._sum.totalAmount || 0,
        todaySalesCount: todaySalesAgg._count,
        todayCashSales: todayCashSales._sum.totalAmount || 0,
        todayInstallmentSales: todayInstallmentSales._sum.totalAmount || 0,
        todayPurchase: todayPurchasesAgg._sum.totalCost || 0,
        todayGrossProfit, todayExpenses: todayExpensesAgg._sum.amount || 0, todayNetProfit,
        weekSales: weekSalesAgg._sum.totalAmount || 0, weekGrossProfit, weekNetProfit,
        monthSales: monthSalesAgg._sum.totalAmount || 0, monthGrossProfit, monthNetProfit,
        totalReceivables, supplierPayables, cashInHand, bankBalance, totalCash: cashInHand + bankBalance,
      },
      stock: { totalMobiles, availableMobiles, soldMobiles, installmentMobiles, reservedMobiles, returnedMobiles, damagedMobiles, stockValue, accessoryStockQty: accessoryStock._sum.quantity || 0, accessoryProductsCount: accessoryStock._count, lowStockProducts: filteredLowStock },
      installments: { dueToday, dueTomorrow: Array(dueTomorrowCount).fill(0), dueThisWeekCount, overdueInstallments, totalPendingInstallments: overdueInstallments.length, completedInstallments, totalReceivable: dueToday.reduce((a,s) => a+(s.amount-s.paidAmount),0) },
      business: { totalCustomers, totalSuppliers, activeEmployees, totalSalesInvoices, totalPurchaseInvoices },
      charts: { daily: dailyChartData, monthly: [], stockDistribution, topBrands: topBrands.map(b => ({ name: b.itemName, total: b._sum.total||0, qty: b._sum.quantity||0 })), topCustomers: topCustomersRaw.map(c => ({ name: c.customerName, total: c._sum.totalAmount||0 })), topSuppliers },
      recentSales, recentNotifications, unreadNotifications,
      employeeOfMonth,
      stockValuationByModel,
      lowStockByModel,
    })
  } catch (err: any) {
    console.error('Dashboard GET error:', err)
    return NextResponse.json({ error: 'Failed to load dashboard data', details: err?.message || String(err) }, { status: 500 })
  }
}

async function getEmployeeOfMonth() {
  try {
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0)
    const employees = await db.employee.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, name: true, jobRole: true, commissionRate: true, sales: { where: { status: { in: ['COMPLETED','PARTIAL_RETURN'] }, date: { gte: monthStart } }, select: { totalAmount: true } } },
    })
    const ranked = employees.map(e => {
      const monthSales = e.sales.reduce((a,s) => a+s.totalAmount, 0)
      return { id: e.id, name: e.name, jobRole: e.jobRole, commissionRate: e.commissionRate, monthSales, salesCount: e.sales.length, commission: monthSales*(e.commissionRate/100) }
    }).sort((a,b) => b.monthSales-a.monthSales)
    return ranked[0] || null
  } catch (err) {
    console.error('getEmployeeOfMonth error:', err)
    return null
  }
}

async function getStockValuationByModel() {
  try {
    const mobiles = await db.mobileInventory.findMany({ where: { status: 'AVAILABLE' }, select: { brand: true, model: true, landedCost: true, sellingPrice: true } })
    const summary: Record<string,any> = {}
    for (const m of mobiles) {
      const key = `${m.brand}-${m.model}`
      if (!summary[key]) summary[key] = { brand: m.brand, model: m.model, count: 0, totalCost: 0, totalSell: 0 }
      summary[key].count++; summary[key].totalCost += m.landedCost; summary[key].totalSell += m.sellingPrice
    }
    const bulkMobiles = await db.product.findMany({ where: { productType: 'MOBILE', quantity: { gt: 0 } }, select: { brand: true, model: true, quantity: true, landedCost: true, retailPrice: true } })
    for (const p of bulkMobiles) {
      const key = `${p.brand}-${p.model}`
      if (!summary[key]) summary[key] = { brand: p.brand||'', model: p.model||'', count: 0, totalCost: 0, totalSell: 0 }
      summary[key].count += p.quantity; summary[key].totalCost += p.landedCost*p.quantity; summary[key].totalSell += p.retailPrice*p.quantity
    }
    return Object.values(summary).map(s => ({ ...s, label: `${s.brand} ${s.model}` })).sort((a,b) => b.totalCost-a.totalCost).slice(0,8)
  } catch (err) {
    console.error('getStockValuationByModel error:', err)
    return []
  }
}

async function getLowStockByModel() {
  try {
    const valuation = await getStockValuationByModel()
    const lowMobiles = valuation.filter(s => s.count <= 2).map(s => ({ brand: s.brand, model: s.model, availableUnits: s.count, label: `${s.brand} ${s.model}`, type: 'MOBILE' }))
    const lowAccessories = await db.product.findMany({
      where: { isActive: true },
      select: { name: true, brand: true, model: true, quantity: true, minStock: true },
      orderBy: { quantity: 'asc' },
      take: 20,
    })
    const lowAcc = lowAccessories
      .filter(p => p.quantity <= p.minStock)
      .map((p: any) => ({ brand: p.brand||'', model: p.model||p.name, availableUnits: p.quantity, minStock: p.minStock, label: p.name, type: 'ACCESSORY' }))
    return [...lowMobiles, ...lowAcc].sort((a,b) => a.availableUnits-b.availableUnits).slice(0,15)
  } catch (err) {
    console.error('getLowStockByModel error:', err)
    return []
  }
}

