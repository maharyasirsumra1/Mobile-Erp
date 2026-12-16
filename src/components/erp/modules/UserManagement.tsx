'use client'

import { useState, useEffect } from 'react'
import { formatDateTime, USER_ROLES } from '@/lib/helpers'
import { Plus, Edit, Trash2, UserCog, Mail, Shield, CheckCircle2, XCircle, Search, Eye, EyeOff, KeyRound } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

const ROLE_BADGES: Record<string, { bg: string; text: string; label: string }> = {
  SUPER_ADMIN: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Super Admin' },
  ADMIN: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Admin' },
  MANAGER: { bg: 'bg-violet-100', text: 'text-violet-700', label: 'Manager' },
  SALESPERSON: { bg: 'bg-cyan-100', text: 'text-cyan-700', label: 'Salesperson' },
  ACCOUNTANT: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Accountant' },
  CASHIER: { bg: 'bg-pink-100', text: 'text-pink-700', label: 'Cashier' },
}

const ROLE_DESCRIPTIONS: Record<string, string> = {
  SUPER_ADMIN: 'Full system access including settings',
  ADMIN: 'Almost everything except critical settings',
  MANAGER: 'Sales, stock, customers, reports',
  SALESPERSON: 'POS and customers',
  ACCOUNTANT: 'Payments, expenses, reports',
  CASHIER: 'POS only — no other modules',
}

interface User {
  id: string
  email: string
  name: string
  role: string
  active: boolean
  lastLoginAt: string | null
  createdAt: string
}

export default function UserManagement({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<User | null>(null)
  const [showForm, setShowForm] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/users')
      const data = await res.json()
      setUsers(data.users || [])
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = users.filter((u) => {
    if (!search) return true
    return u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  })

  const handleDelete = async (u: User) => {
    if (u.id === currentUserId) {
      toast.error("You can't delete your own account")
      return
    }
    if (!confirm(`Delete user "${u.name}"? This cannot be undone.`)) return
    try {
      const res = await fetch(`/api/users/${u.id}`, { method: 'DELETE' })
      if (!res.ok) { toast.error('Failed to delete'); return }
      toast.success('User deleted')
      load()
    } catch { toast.error('Network error') }
  }

  const handleToggleActive = async (u: User) => {
    if (u.id === currentUserId) {
      toast.error("You can't deactivate your own account")
      return
    }
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !u.active }),
      })
      if (!res.ok) { toast.error('Failed'); return }
      toast.success(`User ${!u.active ? 'activated' : 'deactivated'}`)
      load()
    } catch {}
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center ">
            <UserCog className="w-4 h-4 text-white" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">User Management</h2>
            <p className="text-sm text-slate-500">Create and manage user accounts with role-based access</p>
          </div>
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/25">
          <Plus className="w-4 h-4 mr-1" /> Add User
        </Button>
      </div>

      {/* Role legend */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <Shield className="w-3 h-3" /> Role Permissions
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {USER_ROLES.map((r) => {
            const badge = ROLE_BADGES[r.value]
            return (
              <div key={r.value} className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className={`w-7 h-7 rounded-lg ${badge.bg} ${badge.text} flex items-center justify-center shrink-0 font-bold text-xs`}>
                  {r.label.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-900">{r.label}</p>
                  <p className="text-[10px] text-slate-500">{ROLE_DESCRIPTIONS[r.value]}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users by name, email, role..." className="pl-9" />
        </div>
      </div>

      {/* User list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <ScrollArea className="max-h-[60vh]">
          <div className="divide-y">
            {loading && <div className="p-8 text-center text-sm text-slate-500">Loading...</div>}
            {!loading && filtered.length === 0 && (
              <div className="p-12 text-center">
                <UserCog className="w-12 h-12 text-slate-200 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No users found</p>
              </div>
            )}
            {!loading && filtered.map((u) => {
              const badge = ROLE_BADGES[u.role] || ROLE_BADGES.CASHIER
              const isMe = u.id === currentUserId
              return (
                <div key={u.id} className="p-4 hover:bg-slate-50 transition">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${
                      u.role === 'SUPER_ADMIN' ? 'from-emerald-500 to-teal-600'
                      : u.role === 'ADMIN' ? 'from-blue-500 to-cyan-600'
                      : u.role === 'MANAGER' ? 'from-violet-500 to-purple-600'
                      : u.role === 'SALESPERSON' ? 'from-cyan-500 to-blue-600'
                      : u.role === 'ACCOUNTANT' ? 'from-amber-500 to-orange-600'
                      : 'from-pink-500 to-rose-600'
                    } flex items-center justify-center text-white font-bold shrink-0 shadow-sm`}>
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                        {isMe && <Badge className="text-[10px] bg-emerald-100 text-emerald-700 hover:bg-emerald-100">You</Badge>}
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${badge.bg} ${badge.text}`}>
                          {badge.label}
                        </span>
                        {!u.active && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-rose-100 text-rose-700">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" /> {u.email}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {u.lastLoginAt ? `Last login: ${formatDateTime(u.lastLoginAt)}` : 'Never logged in'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleActive(u)}
                        disabled={isMe}
                        title={u.active ? 'Deactivate' : 'Activate'}
                      >
                        {u.active ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-500" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setEditing(u); setShowForm(true) }}
                      >
                        <Edit className="w-4 h-4 text-slate-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(u)}
                        disabled={isMe}
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </div>

      {showForm && <UserForm user={editing} onClose={() => setShowForm(false)} onSaved={load} />}
    </div>
  )
}

function UserForm({ user, onClose, onSaved }: { user: User | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
    role: user?.role || 'CASHIER',
    active: user?.active ?? true,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name || !form.email) { toast.error('Name and email required'); return }
    if (!user && !form.password) { toast.error('Password required for new user'); return }
    if (form.password && form.password.length < 6) { toast.error('Password must be 6+ characters'); return }
    setSaving(true)
    try {
      const url = user ? `/api/users/${user.id}` : '/api/users'
      const method = user ? 'PUT' : 'POST'
      const body: any = { name: form.name, email: form.email, role: form.role, active: form.active }
      if (form.password) body.password = form.password
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      toast.success(user ? 'User updated' : 'User created')
      onSaved(); onClose()
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCog className="w-5 h-5 text-emerald-600" />
            {user ? 'Edit User' : 'Add New User'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Full Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" />
          </div>
          <div>
            <Label>Email *</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="user@mobileshop.com" />
          </div>
          <div>
            <Label>{user ? 'New Password (leave blank to keep)' : 'Password *'}</Label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={user ? '•••••• (unchanged)' : 'Minimum 6 characters'}
                className="pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {USER_ROLES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    <div className="flex flex-col">
                      <span>{r.label}</span>
                      <span className="text-[10px] text-slate-500">{ROLE_DESCRIPTIONS[r.value]}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50">
            <input
              type="checkbox"
              id="active"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="w-4 h-4 rounded"
            />
            <Label htmlFor="active" className="cursor-pointer">Active (user can log in)</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
            {saving ? 'Saving...' : (user ? 'Update User' : 'Create User')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
