import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const notifications = await db.notification.findMany({
    orderBy: { createdAt: 'desc' },
  })
  const unreadCount = await db.notification.count({ where: { isRead: false } })
  return NextResponse.json({ notifications, unreadCount })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const notification = await db.notification.create({
    data: {
      type: body.type,
      title: body.title,
      message: body.message,
      priority: body.priority || 'INFO',
      referenceId: body.referenceId,
      referenceType: body.referenceType,
    },
  })
  return NextResponse.json({ notification })
}

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  if (body.markAllRead) {
    await db.notification.updateMany({ where: { isRead: false }, data: { isRead: true } })
    return NextResponse.json({ ok: true })
  }
  if (body.id) {
    await db.notification.update({ where: { id: body.id }, data: { isRead: body.isRead ?? true } })
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'No action' }, { status: 400 })
}
