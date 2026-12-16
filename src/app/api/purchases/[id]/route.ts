import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const purchase = await db.purchase.findUnique({
    where: { id },
    include: {
      supplier: true,
      items: true,
      payments: true,
      mobiles: true,
    },
  })
  if (!purchase) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ purchase })
}
