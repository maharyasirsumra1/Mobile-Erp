import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const contract = await db.installmentContract.findUnique({
    where: { id },
    include: {
      customer: true,
      sale: { include: { items: true } },
      schedule: { orderBy: { installmentNumber: 'asc' } },
      payments: { orderBy: { date: 'desc' } },
    },
  })
  if (!contract) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ contract })
}
