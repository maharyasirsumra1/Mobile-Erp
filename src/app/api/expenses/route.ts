import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Default expense categories to seed if none exist
const DEFAULT_CATEGORIES = [
  'Rent', 'Electricity', 'Internet', 'Salary', 'Delivery',
  'Marketing', 'Repair', 'Transport', 'Food', 'Miscellaneous'
]

async function ensureCategories() {
  const count = await db.expenseCategory.count()
  if (count === 0) {
    for (const name of DEFAULT_CATEGORIES) {
      try {
        await db.expenseCategory.create({ data: { name } })
      } catch { /* skip duplicates */ }
    }
  }
}

export async function GET(req: NextRequest) {
  await ensureCategories()
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search')
  const categoryId = searchParams.get('categoryId')
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')

  const where: Record<string, unknown> = {}
  if (categoryId) where.categoryId = categoryId
  if (startDate && endDate) {
    where.date = { gte: new Date(startDate), lte: new Date(endDate) }
  }

  const expenses = await db.expense.findMany({
    where,
    orderBy: { date: 'desc' },
    include: { category: true, user: true },
    take: 200,
  })

  const categories = await db.expenseCategory.findMany({ orderBy: { name: 'asc' } })

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const weekStart = new Date(todayStart)
  weekStart.setDate(weekStart.getDate() - weekStart.getDay())
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  const yearStart = new Date(new Date().getFullYear(), 0, 1)

  const todayAgg = await db.expense.aggregate({ where: { date: { gte: todayStart } }, _sum: { amount: true } })
  const weekAgg = await db.expense.aggregate({ where: { date: { gte: weekStart } }, _sum: { amount: true } })
  const monthAgg = await db.expense.aggregate({ where: { date: { gte: monthStart } }, _sum: { amount: true } })
  const yearAgg = await db.expense.aggregate({ where: { date: { gte: yearStart } }, _sum: { amount: true } })

  // Category breakdown
  const categoryBreakdown = await Promise.all(
    categories.map(async (c) => {
      const agg = await db.expense.aggregate({ where: { categoryId: c.id, date: { gte: monthStart } }, _sum: { amount: true } })
      return { name: c.name, value: agg._sum.amount || 0 }
    })
  )

  return NextResponse.json({
    expenses,
    categories,
    summary: {
      today: todayAgg._sum.amount || 0,
      week: weekAgg._sum.amount || 0,
      month: monthAgg._sum.amount || 0,
      year: yearAgg._sum.amount || 0,
    },
    categoryBreakdown,
  })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const nullIfEmpty = (v: any) => (v === '' || v === undefined ? null : v)
  const expense = await db.$transaction(async (tx) => {
    const newExpense = await tx.expense.create({
      data: {
        categoryId: nullIfEmpty(body.categoryId),
        amount: Number(body.amount),
        date: new Date(body.date || new Date()),
        paymentMethod: body.paymentMethod || 'CASH',
        accountType: body.accountType || 'CASH',
        description: body.description,
        attachment: body.attachment,
        userId: body.userId || null,
      },
    })
    // Update cash account
    const cashAccount = await tx.cashAccount.findFirst({ where: { accountType: body.accountType || 'CASH' } })
    if (cashAccount) {
      const newBalance = cashAccount.currentBalance - Number(body.amount)
      await tx.cashAccount.update({
        where: { id: cashAccount.id },
        data: { currentBalance: newBalance },
      })
      await tx.cashTransaction.create({
        data: {
          accountId: cashAccount.id,
          type: 'DEBIT',
          amount: Number(body.amount),
          category: 'EXPENSE',
          reference: body.description || 'Expense',
          description: `Expense - ${body.description || ''}`,
          balanceAfter: newBalance,
        },
      })
    }
    await tx.notification.create({
      data: {
        type: 'EXPENSE_ADDED',
        title: 'Expense recorded',
        message: `Expense of ${Number(body.amount).toFixed(2)} recorded${body.description ? `: ${body.description}` : '.'}`,
        priority: 'INFO',
        referenceId: newExpense.id,
        referenceType: 'EXPENSE',
      },
    })

    return newExpense
  })
  return NextResponse.json({ expense })
}
