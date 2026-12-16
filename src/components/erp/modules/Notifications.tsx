'use client'

import { useState, useEffect } from 'react'
import { formatDateTime } from '@/lib/helpers'
import { Bell, CheckCircle2, AlertCircle, Clock, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'

export default function Notifications({ onMarkAllRead }: { onMarkAllRead: () => Promise<void> | void }) {
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications')
      const data = await res.json()
      setNotifications(data.notifications || [])
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const markRead = async (id: string) => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isRead: true }),
    })
    load()
  }

  const markAll = async () => {
    await onMarkAllRead()
    load()
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Notifications</h1>
          <p className="text-xs text-slate-500">All system alerts and reminders</p>
        </div>
        <Button variant="outline" onClick={markAll}>Mark all as read</Button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <ScrollArea className="h-[calc(100vh-220px)]">
          <div className="divide-y">
            {loading && <div className="p-8 text-center text-sm text-slate-500">Loading...</div>}
            {!loading && notifications.length === 0 && (
              <div className="p-12 text-center">
                <Bell className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No notifications</p>
              </div>
            )}
            {!loading && notifications.map((n) => (
              <div key={n.id} className={`p-4 hover:bg-slate-50 ${!n.isRead ? 'bg-emerald-50/30' : ''}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 ${n.priority === 'CRITICAL' ? 'text-rose-500' : n.priority === 'WARNING' ? 'text-amber-500' : 'text-emerald-500'}`}>
                    {n.priority === 'CRITICAL' ? <AlertCircle className="w-5 h-5" /> : n.priority === 'WARNING' ? <Clock className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium">{n.title}</p>
                      {!n.isRead && <Badge className="text-[10px] bg-emerald-100 text-emerald-700">New</Badge>}
                      <Badge variant="outline" className="text-[10px]">{n.type.replace(/_/g, ' ')}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">{n.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
