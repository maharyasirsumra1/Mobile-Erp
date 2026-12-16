import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession, createSession } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getSession()
    return NextResponse.json({ user: session ?? null })
  } catch (e: any) {
    console.error('GET /api/auth error:', e)
    return NextResponse.json({ user: null }, { status: 200 })
  }
}

export async function POST(req: NextRequest) {
  try {
    let body
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const { email, password } = body || {}
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
    }

    const cleanEmail = String(email).trim().toLowerCase()
    const user = await db.user.findFirst({
      where: {
        email: cleanEmail,
      },
    })

    if (!user || !user.active) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    const bcrypt = await import('bcryptjs')
    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    const session = await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    })

    return NextResponse.json({ user: session })
  } catch (e: any) {
    console.error('Login error:', e)
    const detail = e?.message ? `: ${e.message}` : ''
    return NextResponse.json({ error: `Login failed${detail}` }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const { destroySession } = await import('@/lib/auth')
    await destroySession()
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('DELETE /api/auth error:', e)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
