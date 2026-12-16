import { NextRequest, NextResponse } from 'next/server'

// API routes read/write Firestore with the signed-in user's Firebase
// ID token cookie. Without it every route used to crash with an empty
// 500 (Firestore permission denied). Return a clean 401 instead so the
// UI can ask the user to sign in again. Data itself stays protected by
// Firestore Security Rules; this only improves the error shape.
export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === '/api/auth') return NextResponse.next()
  const hasToken =
    req.cookies.get('mserp_idtoken')?.value || req.cookies.get('mserp_refresh')?.value
  if (!hasToken) {
    return NextResponse.json({ error: 'Please sign in again' }, { status: 401 })
  }
  return NextResponse.next()
}

export const config = {
  matcher: '/api/:path*',
}
