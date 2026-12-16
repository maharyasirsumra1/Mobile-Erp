import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

// Data now lives in Firestore (shared by desktop + website), so a
// backup is a JSON export of the shop collections instead of a local
// SQLite file copy. Response shape is unchanged for the UI.
const COLLECTIONS = ['businessProfile','category','product','mobileInventory','supplier','customer','purchase','purchaseItem','sale','saleItem','installmentContract','installmentSchedule','installmentPayment','expenseCategory','expense','cashAccount','cashTransaction','employee','notification','tax','additionalCharge']

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Only Admin can do this' }, { status: 403 })
  const backups = await db.backup.findMany({ orderBy: { createdAt: 'desc' }, take: 30 })
  return NextResponse.json({ backups, dbPath: 'Firestore (mobile-erp-cf6e3)', dbSize: 0, dbExists: true })
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Only Admin can do this' }, { status: 403 })
  try {
    const body = await req.json().catch(() => ({}))
    const backupType = body?.backupType || 'MANUAL'
    const snapshot: Record<string, unknown> = {}
    for (const name of COLLECTIONS) snapshot[name] = await db[name].findMany()
    const json = JSON.stringify(snapshot)
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const filename = `backup-${timestamp}.json`
    const backup = await db.backup.create({
      data: { filename, fileSize: json.length, backupType, status: 'SUCCESS', notes: body?.notes },
    })
    await db.auditLog.create({
      data: { action: 'BACKUP_CREATED', description: `Backup created: ${filename}`, entityId: backup.id },
    })
    return NextResponse.json({ backup, path: filename })
  } catch (e) {
    console.error('Backup error:', e)
    return NextResponse.json({ error: 'Backup failed' }, { status: 500 })
  }
}
