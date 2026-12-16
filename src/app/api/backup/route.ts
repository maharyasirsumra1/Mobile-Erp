import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import fs from 'fs'
import path from 'path'

function getDbPath(): string {
  const dbUrl = process.env.DATABASE_URL
  if (dbUrl && dbUrl.startsWith('file:')) {
    const rawPath = dbUrl.replace('file:', '')
    return path.resolve(rawPath)
  }
  return path.join(process.cwd(), 'prisma', 'db', 'custom.db')
}

const DB_PATH = getDbPath()
const DB_DIR = path.dirname(DB_PATH)
const BACKUP_DIR = path.join(DB_DIR, 'backups')

export async function GET() {
  const backups = await db.backup.findMany({ orderBy: { createdAt: 'desc' }, take: 30 })
  const dbExists = fs.existsSync(/*turbopackIgnore: true*/ DB_PATH)
  const dbSize = dbExists ? fs.statSync(/*turbopackIgnore: true*/ DB_PATH).size : 0
  return NextResponse.json({ backups, dbPath: DB_PATH, dbSize, dbExists })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const backupType = body?.backupType || 'MANUAL'

    if (!fs.existsSync(/*turbopackIgnore: true*/ BACKUP_DIR)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ BACKUP_DIR, { recursive: true })
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const filename = `backup-${timestamp}.db`
    const backupPath = path.join(BACKUP_DIR, filename)

    if (fs.existsSync(/*turbopackIgnore: true*/ DB_PATH)) {
      fs.copyFileSync(/*turbopackIgnore: true*/ DB_PATH, backupPath)
    }

    const stat = fs.statSync(/*turbopackIgnore: true*/ backupPath)
    const backup = await db.backup.create({
      data: {
        filename,
        fileSize: stat.size,
        backupType,
        status: 'SUCCESS',
        notes: body?.notes,
      },
    })

    await db.auditLog.create({
      data: {
        action: 'BACKUP_CREATED',
        description: `Backup created: ${filename}`,
        entityId: backup.id,
      },
    })

    return NextResponse.json({ backup, path: backupPath })
  } catch (e) {
    console.error('Backup error:', e)
    return NextResponse.json({ error: 'Backup failed' }, { status: 500 })
  }
}
