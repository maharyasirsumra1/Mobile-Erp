import { NextRequest, NextResponse } from 'next/server'
import { getSession, createSession, verifyCredentials, verifyIdToken } from '@/lib/auth'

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

    const { email, password, idToken, refreshToken } = body || {}
    let user
    try {
      if (idToken) {
        // Website and desktop both sign in to Firebase directly in the
        // browser/renderer, then send the ID token here for the session.
        user = await verifyIdToken(String(idToken), refreshToken ? String(refreshToken) : undefined)
      } else {
        if (!email || !password) {
          return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
        }
        user = await verifyCredentials(String(email).trim().toLowerCase(), password)
      }
    } catch (e: any) {
      const code = String(e?.message || '')
      console.error('Firebase sign-in failed:', code)
      if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_ID_TOKEN|TOKEN_EXPIRED|USER_NOT_FOUND/.test(code)) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
      }
      if (/TOO_MANY_ATTEMPTS/.test(code)) {
        return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes and try again.' }, { status: 429 })
      }
      if (/USER_DISABLED/.test(code)) {
        return NextResponse.json({ error: 'This account has been disabled.' }, { status: 403 })
      }
      return NextResponse.json(
        { error: 'Could not reach Firebase. Check your internet connection and try again.' },
        { status: 502 },
      )
    }
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }
    const session = await createSession(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      user.idToken,
      user.refreshToken,
    )

    return NextResponse.json({ user: session })
  } catch (e: any) {
    console.error('Login error:', e)
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 })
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
