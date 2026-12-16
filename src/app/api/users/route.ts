import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { firebaseSignUp } from '@/lib/firebase'

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Only Admin can do this' }, { status: 403 })
  const users = await db.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      active: true,
      lastLoginAt: true,
      createdAt: true,
    },
  })
  return NextResponse.json({ users })
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Only Admin can do this' }, { status: 403 })
  try {
    const body = await req.json()
    const { name, email, password, role } = body

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    const existing = await db.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 400 })
    }

    const auth = await firebaseSignUp(String(email).trim().toLowerCase(), password)
    const user = await db.user.create({
      data: {
        id: auth.localId,
        name,
        email: String(email).trim().toLowerCase(),
        role: role || 'CASHIER',
        active: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        active: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ user })
  } catch (e) {
    console.error('Create user error:', e)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}
