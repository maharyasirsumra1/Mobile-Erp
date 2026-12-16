import { db } from '@/lib/db'
import { firebaseSignIn, firebaseLookup } from '@/lib/firebase'
import { dbWithToken } from '@/lib/db'
import { cookies } from 'next/headers'

export interface SessionUser {
  id: string
  email: string
  name: string
  role: string
}

const SESSION_COOKIE = 'mserp_session'
const SESSION_DURATION = 7 * 24 * 60 * 60 // 7 days in seconds

export async function createSession(user: { id: string; email: string; name: string; role: string }, idToken?: string, refreshToken?: string) {
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: Date.now() + SESSION_DURATION * 1000,
  }
  const token = Buffer.from(JSON.stringify(payload)).toString('base64')
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: !!process.env.VERCEL, // https on Vercel; desktop runs on http://127.0.0.1
    sameSite: 'lax',
    maxAge: SESSION_DURATION,
    path: '/',
  })

  if (idToken) {
    cookieStore.set('mserp_idtoken', idToken, { httpOnly: true, secure: !!process.env.VERCEL, sameSite: 'lax', maxAge: SESSION_DURATION, path: '/' })
  }
  if (refreshToken) {
    cookieStore.set('mserp_refresh', refreshToken, { httpOnly: true, secure: !!process.env.VERCEL, sameSite: 'lax', maxAge: SESSION_DURATION, path: '/' })
  }
  const scopedDb = idToken ? dbWithToken(idToken) : db
  try {
    await scopedDb.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })
  } catch (err) {
    console.error('Failed to update lastLoginAt:', err)
  }

  try {
    await scopedDb.auditLog.create({
      data: {
        userId: user.id,
        userName: user.name,
        action: 'LOGIN',
        description: 'User logged in',
      },
    })
  } catch (err) {
    console.error('Failed to create login audit log:', err)
  }

  return payload
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(SESSION_COOKIE)?.value
    if (!token) return null
    const payload = JSON.parse(Buffer.from(token, 'base64').toString())
    if (payload.exp && Date.now() > payload.exp) {
      return null
    }
    // The session cookie alone is not proof of login: it must belong to
    // the Firebase ID token cookie set at sign-in (same account id).
    // Firestore rules verify that token on every data request.
    const idToken = cookieStore.get('mserp_idtoken')?.value
    const refresh = cookieStore.get('mserp_refresh')?.value
    if (!idToken && !refresh) return null
    if (idToken) {
      const claims = JSON.parse(Buffer.from(idToken.split('.')[1] || '', 'base64url').toString())
      if (claims.user_id !== payload.id && claims.sub !== payload.id) return null
    }
    return {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    }
  } catch {
    return null
  }
}

export async function destroySession() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  cookieStore.delete('mserp_idtoken')
  cookieStore.delete('mserp_refresh')
}

async function profileForAuth(auth: { localId: string; idToken: string; refreshToken?: string }, email: string) {
  const scopedDb = dbWithToken(auth.idToken)
  let user = await scopedDb.user.findUnique({ where: { id: auth.localId } })
  if (!user) {
    // First login of an account created in Firebase Console / User
    // Management: create its profile. The very first profile is the
    // shop owner (SUPER_ADMIN); later ones default to CASHIER until
    // an admin changes the role in User Management.
    const existing = await scopedDb.user.findMany({ take: 1 })
    user = await scopedDb.user.create({
      data: {
        id: auth.localId,
        email,
        name: email.split('@')[0],
        role: existing.length === 0 ? 'SUPER_ADMIN' : 'CASHIER',
        active: true,
      },
    })
  }
  if (!user.active) return null
  return { ...user, idToken: auth.idToken, refreshToken: auth.refreshToken }
}

export async function verifyCredentials(email: string, password: string) {
  const auth = await firebaseSignIn(email, password)
  return profileForAuth(auth, email)
}

// Client (website browser / Electron renderer) already signed in to
// Firebase directly; verify that token here and load the same profile.
export async function verifyIdToken(idToken: string, refreshToken?: string) {
  const account = await firebaseLookup(idToken)
  return profileForAuth({ localId: account.localId, idToken, refreshToken }, account.email)
}

// Admin (SUPER_ADMIN / ADMIN) has full access and can change anything;
// critical changes (settings, users, backup) are admin-only.
export function isAdminRole(role?: string | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}
export async function requireAdmin(): Promise<SessionUser | null> {
  const session = await getSession()
  return session && isAdminRole(session.role) ? session : null
}
