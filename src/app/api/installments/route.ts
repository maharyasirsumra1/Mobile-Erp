import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const customerId = searchParams.get('customerId')

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (customerId) where.customerId = customerId

  const contracts = await db.installmentContract.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      customer: true,
      sale: { include: { items: true } },
      schedule: { orderBy: { installmentNumber: 'asc' } },
      payments: { orderBy: { date: 'desc' } },
    },
  })

  const result = await Promise.all(
    contracts.map(async (c) => {
      const nextDue = await db.installmentSchedule.findFirst({
        where: { contractId: c.id, status: { in: ['UPCOMING', 'DUE_TODAY', 'DUE_SOON', 'OVERDUE', 'PARTIALLY_PAID'] } },
        orderBy: { dueDate: 'asc' },
      })
      return { ...c, nextDue }
    })
  )

  return NextResponse.json({ contracts: result })
}
