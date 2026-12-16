import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sale = await db.sale.findUnique({
    where: { id },
    include: {
      customer: true,
      items: { include: { mobiles: true, product: true } },
      installments: { include: { schedule: true, payments: true } },
      payments: true,
      cashier: true,
      employee: true,
      returns: { include: { items: true } },
    },
  })
  if (!sale) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ sale })
}
