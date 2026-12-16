'use client'

import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail, ShieldCheck, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { firebaseConfig } from '@/lib/firebase'

export default function Login() {
  const [email, setEmail] = useState('maharyasirsumra42@gmail.com')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!email || !password) {
      toast.error('Enter your email and password')
      return
    }

    setLoading(true)
    try {
      // Sign in to Firebase directly from the browser / desktop app,
      // exactly like the website, then let the app server verify the
      // token and create the session. Same account, same data.
      const authResponse = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password, returnSecureToken: true }),
        },
      )
      const authData = await authResponse.json().catch(() => ({}))
      if (!authResponse.ok || !authData.idToken) {
        const code = String(authData?.error?.message || '')
        if (/TOO_MANY_ATTEMPTS/.test(code)) {
          toast.error('Too many attempts. Please wait a few minutes and try again.')
        } else if (/USER_DISABLED/.test(code)) {
          toast.error('This account has been disabled.')
        } else {
          toast.error('Invalid email or password')
        }
        return
      }

      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: authData.idToken, refreshToken: authData.refreshToken }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        toast.error(data.error || 'Unable to sign in')
        return
      }
      window.location.reload()
    } catch {
      toast.error('Could not reach Firebase. Check your internet connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page min-h-screen p-4 sm:p-6">
      <div className="login-orb login-orb-one" />
      <div className="login-orb login-orb-two" />
      <div className="relative mx-auto flex min-h-[calc(100vh-2rem)] max-w-5xl items-center justify-center sm:min-h-[calc(100vh-3rem)]">
        <section className="login-shell grid w-full overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/70 shadow-2xl shadow-slate-950/40 backdrop-blur-xl lg:grid-cols-[1.05fr_.95fr]">
          <div className="hidden min-h-[620px] flex-col justify-between border-r border-white/10 bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 p-10 text-white lg:flex">
            <div>
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-white/15 ring-1 ring-white/25">
                <img src="/logo.png" alt="Mobile Shop ERP" className="h-full w-full object-cover" />
              </div>
              <p className="mt-8 text-xs font-bold uppercase tracking-[0.22em] text-emerald-50/80">Desktop &amp; website — Firebase sync</p>
              <h1 className="mt-3 max-w-sm text-4xl font-bold leading-tight tracking-tight">Your shop, clearly in control.</h1>
              <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">A focused workspace for sales, stock, payments, and business records—synced live between desktop and website.</p>
            </div>
            <div className="space-y-3">
              <Feature icon={ShieldCheck} text="A secure sign-in is required every time the desktop app opens." />
              <Feature icon={Smartphone} text="Set up your shop your way from a clean, empty workspace." />
            </div>
          </div>

          <div className="flex min-h-[620px] flex-col justify-center bg-white px-6 py-10 sm:px-12">
            <div className="mx-auto w-full max-w-sm">
              <div className="mb-9 lg:hidden">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25">
                  <img src="/logo.png" alt="Mobile Shop ERP" className="h-full w-full object-cover" />
                </div>
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">Welcome back</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Sign in to your shop</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Enter your account details to continue to Mobile Shop ERP.</p>

              <form onSubmit={handleLogin} className="mt-8 space-y-5">
                <label className="block">
                  <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-slate-600">Email address</span>
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="login-input pl-10"
                      placeholder="you@shop.com"
                      autoComplete="email"
                      autoFocus
                      required
                    />
                  </span>
                </label>

                <label className="block">
                  <span className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-slate-600">Password</span>
                  <span className="relative block">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="login-input px-10"
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>

                <button type="submit" disabled={loading} className="login-submit">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign in <ArrowRight className="h-4 w-4" /></>}
                </button>
              </form>

              <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-5 text-slate-500">
                Sign in with <span className="font-medium text-slate-700">maharyasirsumra42@gmail.com</span> — the same account works on the website and the desktop app, with the same data.
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

function Feature({ icon: Icon, text }: { icon: typeof ShieldCheck; text: string }) {
  return (
    <div className="flex items-center gap-3 text-sm leading-5 text-white/90">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20"><Icon className="h-4 w-4" /></span>
      {text}
    </div>
  )
}
