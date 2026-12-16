import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'

export interface SessionUser {
  id: string
  email: string
  name: string
  role: string
}

const SESSION_COOKIE = 'mserp_session'
const SESSION_DURATION = 7 * 24 * 60 * 60 // 7 days in seconds

export async function createSession(user: { id: string; email: string; name: string; role: string }) {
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
    secure: false, // desktop/offline mode
    sameSite: 'lax',
    maxAge: SESSION_DURATION,
    path: '/',
  })

  try {
    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })
  } catch (err) {
    console.error('Failed to update lastLoginAt:', err)
  }

  try {
    await db.auditLog.create({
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
}

export async function verifyCredentials(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email } })
  if (!user || !user.active) return null
  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return null
  return user
}
