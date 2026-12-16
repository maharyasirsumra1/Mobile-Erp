'use client'

import { useState, useEffect } from 'react'
import { formatDateTime, formatCurrency } from '@/lib/helpers'
import { Database, Download, Upload, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'

export default function BackupRestore() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/backup')
      const d = await res.json()
      setData(d)
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const createBackup = async (type = 'MANUAL') => {
    setCreating(true)
    try {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupType: type }),
      })
      if (!res.ok) { toast.error('Backup failed'); return }
      const data = await res.json()
      toast.success(`Backup created: ${data.backup.filename}`)
      load()
    } catch { toast.error('Network error') } finally { setCreating(false) }
  }

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Backup & Restore</h1>
        <p className="text-xs text-slate-500">Protect your business data with regular backups</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <Database className="w-8 h-8 text-emerald-600 mb-3" />
          <p className="text-xs text-slate-500">Database Size</p>
          <p className="text-xl font-bold">{data?.dbSize ? `${(data.dbSize / 1024).toFixed(1)} KB` : '-'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <CheckCircle2 className="w-8 h-8 text-blue-600 mb-3" />
          <p className="text-xs text-slate-500">Database Status</p>
          <p className="text-xl font-bold text-emerald-600">{data?.dbExists ? 'Healthy' : 'Not Found'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <Database className="w-8 h-8 text-amber-600 mb-3" />
          <p className="text-xs text-slate-500">Total Backups</p>
          <p className="text-xl font-bold">{data?.backups?.length || 0}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-900 mb-3">Create Backup</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Button onClick={() => createBackup('MANUAL')} disabled={creating} className="bg-emerald-600 hover:bg-emerald-700">
            <Download className="w-4 h-4 mr-1" /> {creating ? 'Creating...' : 'Manual Backup'}
          </Button>
          <Button variant="outline" onClick={() => createBackup('AUTO')} disabled={creating}>
            <RefreshCw className="w-4 h-4 mr-1" /> Quick Backup
          </Button>
          <Button variant="outline" disabled>
            <Upload className="w-4 h-4 mr-1" /> Restore (Coming Soon)
          </Button>
        </div>
        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <div className="text-xs text-amber-900">
            <p className="font-semibold">Backup Best Practices</p>
            <ul className="list-disc list-inside mt-1 space-y-0.5">
              <li>Create a manual backup at the end of each business day</li>
              <li>Copy backup files to an external drive or cloud storage weekly</li>
              <li>Test restore procedure monthly to verify backup integrity</li>
              <li>Never delete old backup files - keep at least 30 days of history</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="font-semibold">Backup History</h3>
        </div>
        <ScrollArea className="h-64">
          <div className="divide-y">
            {loading && <div className="p-8 text-center text-sm text-slate-500">Loading...</div>}
            {!loading && data?.backups?.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">No backups yet</div>
            )}
            {!loading && data?.backups?.map((b: any) => (
              <div key={b.id} className="p-3 flex items-center gap-3 hover:bg-slate-50">
                <Database className="w-5 h-5 text-slate-400" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-mono truncate">{b.filename}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(b.createdAt)} • {(b.fileSize / 1024).toFixed(1)} KB</p>
                </div>
                <Badge variant={b.status === 'SUCCESS' ? 'default' : 'destructive'} className="text-[10px]">{b.status}</Badge>
                <Badge variant="outline" className="text-[10px]">{b.backupType}</Badge>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
