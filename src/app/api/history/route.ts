import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfDayPKT, endOfDayPKT } from '@/lib/datetime'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || 'all' // all | sales | purchases | expenses
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')
  const search = searchParams.get('search') || ''
  const page = Number(searchParams.get('page')) || 1
  const limit = Number(searchParams.get('limit')) || 50

  const start = startDate ? startOfDayPKT(new Date(startDate + 'T12:00:00+05:00')) : new Date(startOfDayPKT().getTime() - 30 * 86400000)
  const end = endDate ? endOfDayPKT(new Date(endDate + 'T12:00:00+05:00')) : endOfDayPKT()

  const skip = (page - 1) * limit

  let sales: any[] = []
  let purchases: any[] = []
  let expenses: any[] = []

  if (type === 'all' || type === 'sales') {
    const where: any = { date: { gte: start, lte: end } }
    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search } },
        { customerName: { contains: search } },
        { customerPhone: { contains: search } },
      ]
    }
    sales = await db.sale.findMany({
      where,
      orderBy: { date: 'desc' },
      take: type === 'all' ? 200 : limit,
      skip: type === 'all' ? 0 : skip,
      include: {
        items: true,
        cashier: { select: { name: true } },
      },
    })
  }

  if (type === 'all' || type === 'purchases') {
    const where: any = { date: { gte: start, lte: end } }
    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search } },
        { notes: { contains: search } },
      ]
    }
    purchases = await db.purchase.findMany({
      where,
      orderBy: { date: 'desc' },
      take: type === 'all' ? 200 : limit,
      skip: type === 'all' ? 0 : skip,
      include: {
        supplier: { select: { name: true } },
        items: true,
      },
    })
  }

  if (type === 'all' || type === 'expenses') {
    const where: any = { date: { gte: start, lte: end } }
    if (search) {
      where.OR = [
        { description: { contains: search } },
      ]
    }
    expenses = await db.expense.findMany({
      where,
      orderBy: { date: 'desc' },
      take: type === 'all' ? 200 : limit,
      skip: type === 'all' ? 0 : skip,
      include: {
        category: { select: { name: true } },
        user: { select: { name: true } },
      },
    })
  }

  // Build unified timeline
  const timeline: any[] = [
    ...sales.map((s) => ({
      id: s.id,
      type: 'sale',
      date: s.date,
      reference: s.invoiceNumber,
      description: `Sale to ${s.customerName || 'Walk-in'}`,
      amount: s.totalAmount,
      details: {
        saleType: s.saleType,
        paymentMethod: s.paymentMethod,
        paidAmount: s.paidAmount,
        remainingAmount: s.remainingAmount,
        itemCount: s.items?.length || 0,
        cashier: s.cashier?.name,
        status: s.status,
      },
    })),
    ...purchases.map((p) => ({
      id: p.id,
      type: 'purchase',
      date: p.date,
      reference: p.invoiceNumber,
      description: `Purchase from ${p.supplier?.name || 'Supplier'}`,
      amount: p.totalCost,
      details: {
        paymentType: p.paymentType,
        paidAmount: p.paidAmount,
        remainingBalance: p.remainingBalance,
        itemCount: p.items?.length || 0,
        supplier: p.supplier?.name,
      },
    })),
    ...expenses.map((e) => ({
      id: e.id,
      type: 'expense',
      date: e.date,
      reference: e.id.slice(0, 8).toUpperCase(),
      description: e.description || e.category?.name || 'Expense',
      amount: e.amount,
      details: {
        category: e.category?.name,
        paymentMethod: e.paymentMethod,
        addedBy: e.user?.name,
      },
    })),
  ]

  // Sort by date desc
  timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  // Summary totals for period
  const totalSales = sales.reduce((s, x) => s + (x.totalAmount || 0), 0)
  const totalPurchases = purchases.reduce((s, x) => s + (x.totalCost || 0), 0)
  const totalExpenses = expenses.reduce((s, x) => s + (x.amount || 0), 0)

  return NextResponse.json({
    timeline: type === 'all' ? timeline : timeline.slice(skip, skip + limit),
    summary: {
      totalSales,
      totalPurchases,
      totalExpenses,
      netFlow: totalSales - totalPurchases - totalExpenses,
      count: { sales: sales.length, purchases: purchases.length, expenses: expenses.length },
    },
    total: timeline.length,
  })
}
