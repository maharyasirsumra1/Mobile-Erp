import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const existing = await db.cashAccount.findMany({ take: 1 })
  if (existing.length === 0) {
    for (const acc of [
      { name: 'Cash', accountType: 'CASH' },
      { name: 'Bank', accountType: 'BANK' },
      { name: 'JazzCash', accountType: 'JAZZCASH' },
      { name: 'Easypaisa', accountType: 'EASYPAISA' },
    ]) { try { await db.cashAccount.create({ data: acc }) } catch { /* exists */ } }
  }
  const accounts = await db.cashAccount.findMany({
    orderBy: { accountType: 'asc' },
    include: {
      transactions: {
        orderBy: { date: 'desc' },
        take: 50,
      },
    },
  })

  const totalBalance = accounts.reduce((acc, a) => acc + a.currentBalance, 0)
  const byType = accounts.reduce((acc, a) => {
    acc[a.accountType] = (acc[a.accountType] || 0) + a.currentBalance
    return acc
  }, {} as Record<string, number>)

  return NextResponse.json({ accounts, totalBalance, byType })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const account = await db.cashAccount.create({
    data: {
      name: body.name,
      accountType: body.accountType || 'CASH',
      openingBalance: Number(body.openingBalance) || 0,
      currentBalance: Number(body.openingBalance) || 0,
    },
  })
  return NextResponse.json({ account })
}
