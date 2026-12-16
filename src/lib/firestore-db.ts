// Firestore-backed data layer.
// Desktop (Electron local server) and website (Vercel) both talk to the
// SAME Firestore database (project mobile-erp-cf6e3), so data stays in
// sync everywhere. API routes keep calling db.<model>.<method>() exactly
// as before; only storage changed from local SQLite to Firestore.
// Requests carry the signed-in user's Firebase ID token (httpOnly
// cookie set at login), so Firestore Security Rules apply.

import { cookies } from 'next/headers'
import { firebaseConfig } from '@/lib/firebase'

type Row = Record<string, any>
const BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`

const ONE: Record<string, Record<string, [string, string]>> = {"product":{"category":["category","categoryId"]},"mobileInventory":{"product":["product","productId"],"supplier":["supplier","supplierId"],"purchase":["purchase","purchaseId"],"purchaseItem":["purchaseItem","purchaseItemId"],"sale":["sale","saleId"],"saleItem":["saleItem","saleItemId"],"customer":["customer","customerId"]},"imeiHistory":{"mobile":["mobileInventory","mobileId"],"user":["user","userId"]},"warranty":{"mobile":["mobileInventory","mobileId"]},"supplierTransaction":{"supplier":["supplier","supplierId"]},"supplierPayment":{"supplier":["supplier","supplierId"],"purchase":["purchase","purchaseId"]},"customerTransaction":{"customer":["customer","customerId"]},"customerPayment":{"customer":["customer","customerId"],"sale":["sale","saleId"],"installmentContract":["installmentContract","installmentContractId"]},"purchase":{"supplier":["supplier","supplierId"]},"purchaseItem":{"purchase":["purchase","purchaseId"],"product":["product","productId"]},"sale":{"customer":["customer","customerId"],"cashier":["user","cashierId"],"employee":["employee","employeeId"]},"saleItem":{"sale":["sale","saleId"],"product":["product","productId"]},"installmentContract":{"customer":["customer","customerId"],"sale":["sale","saleId"],"mobile":["mobileInventory","mobileId"]},"installmentSchedule":{"contract":["installmentContract","contractId"]},"installmentPayment":{"contract":["installmentContract","contractId"],"schedule":["installmentSchedule","scheduleId"],"customer":["customer","customerId"],"collectedBy":["user","collectedById"]},"expense":{"category":["expenseCategory","categoryId"],"user":["user","userId"]},"return":{"sale":["sale","saleId"]},"returnItem":{"return":["return","returnId"]},"stockMovement":{"product":["product","productId"],"user":["user","userId"]},"cashTransaction":{"account":["cashAccount","accountId"]},"employeeAttendance":{"employee":["employee","employeeId"]},"auditLog":{"user":["user","userId"]}}
const MANY: Record<string, Record<string, [string, string]>> = {"user":{"auditLogs":["auditLog","userId"],"sales":["sale","cashierId"],"expenses":["expense","userId"],"stockAdjust":["stockMovement","userId"],"payments":["installmentPayment","collectedById"],"imeiHistory":["imeiHistory","userId"]},"category":{"products":["product","categoryId"]},"product":{"mobiles":["mobileInventory","productId"],"saleItems":["saleItem","productId"],"purchaseItems":["purchaseItem","productId"],"stockMovements":["stockMovement","productId"]},"mobileInventory":{"installmentContracts":["installmentContract","mobileId"],"imeiHistory":["imeiHistory","mobileId"],"warranties":["warranty","mobileId"]},"supplier":{"purchases":["purchase","supplierId"],"payments":["supplierPayment","supplierId"],"mobiles":["mobileInventory","supplierId"],"transactions":["supplierTransaction","supplierId"]},"customer":{"sales":["sale","customerId"],"installmentContracts":["installmentContract","customerId"],"payments":["customerPayment","customerId"],"installmentPayments":["installmentPayment","customerId"],"transactions":["customerTransaction","customerId"],"mobiles":["mobileInventory","customerId"]},"purchase":{"items":["purchaseItem","purchaseId"],"payments":["supplierPayment","purchaseId"],"mobiles":["mobileInventory","purchaseId"]},"purchaseItem":{"mobiles":["mobileInventory","purchaseItemId"]},"sale":{"items":["saleItem","saleId"],"payments":["customerPayment","saleId"],"installments":["installmentContract","saleId"],"returns":["return","saleId"],"mobiles":["mobileInventory","saleId"]},"saleItem":{"mobiles":["mobileInventory","saleItemId"]},"installmentContract":{"schedule":["installmentSchedule","contractId"],"payments":["installmentPayment","contractId"],"customerPayments":["customerPayment","installmentContractId"]},"installmentSchedule":{"payments":["installmentPayment","scheduleId"]},"expenseCategory":{"expenses":["expense","categoryId"]},"return":{"items":["returnItem","returnId"]},"cashAccount":{"transactions":["cashTransaction","accountId"]},"employee":{"attendance":["employeeAttendance","employeeId"],"sales":["sale","employeeId"]}}

async function cookieToken(): Promise<string | null> {
  try { return (await cookies()).get('mserp_idtoken')?.value || null } catch { return null }
}

async function refreshIdToken(): Promise<string | null> {
  try {
    const store = await cookies()
    const refresh = store.get('mserp_refresh')?.value
    if (!refresh) return null
    const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${firebaseConfig.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refresh)}`,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.id_token) return null
    try {
      store.set('mserp_idtoken', data.id_token, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/' })
      if (data.refresh_token) store.set('mserp_refresh', data.refresh_token, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/' })
    } catch { /* cookie set may be unavailable in some contexts */ }
    return data.id_token
  } catch { return null }
}

async function fsFetch(path: string, init: RequestInit = {}, tokenOverride?: string, retried = false): Promise<any> {
  const token = tokenOverride || (await cookieToken())
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store',
  })
  if (res.status === 401 && !tokenOverride && !retried) {
    const fresh = await refreshIdToken()
    if (fresh) return fsFetch(path, init, fresh, true)
  }
  if (res.status === 404) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error?.message || `Firestore request failed (${res.status})`)
  return data
}

function toFsValue(v: any): any {
  if (v === null || v === undefined) return { nullValue: null }
  if (v instanceof Date) return { timestampValue: v.toISOString() }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  if (typeof v === 'string') return { stringValue: v }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsValue) } }
  if (typeof v === 'object') return { mapValue: { fields: toFsFields(v) } }
  return { stringValue: String(v) }
}
function toFsFields(obj: Row): Row {
  const f: Row = {}
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) f[k] = toFsValue(v)
  return f
}
function fromFsValue(v: any): any {
  if (!v || typeof v !== 'object') return null
  if ('nullValue' in v) return null
  if ('booleanValue' in v) return v.booleanValue
  if ('integerValue' in v) return Number(v.integerValue)
  if ('doubleValue' in v) return v.doubleValue
  if ('stringValue' in v) return v.stringValue
  if ('timestampValue' in v) return v.timestampValue
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFsValue)
  if ('mapValue' in v) return fromFsFields(v.mapValue.fields || {})
  return null
}
function fromFsFields(fields: Row): Row {
  const o: Row = {}
  for (const [k, v] of Object.entries(fields)) o[k] = fromFsValue(v)
  return o
}
function docToRow(doc: any): Row {
  return { ...fromFsFields(doc.fields || {}), id: String(doc.name || '').split('/').pop() }
}
async function listAll(collection: string, token?: string): Promise<Row[]> {
  const rows: Row[] = []
  let pageToken = ''
  do {
    const qs = new URLSearchParams({ pageSize: '300' })
    if (pageToken) qs.set('pageToken', pageToken)
    const data = await fsFetch(`/${collection}?${qs}`, {}, token)
    for (const doc of data?.documents || []) rows.push(docToRow(doc))
    pageToken = data?.nextPageToken || ''
  } while (pageToken)
  return rows
}
async function getDoc(collection: string, id: string, token?: string): Promise<Row | null> {
  const data = await fsFetch(`/${collection}/${encodeURIComponent(id)}`, {}, token)
  return data ? docToRow(data) : null
}
const cuid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12)
const norm = (v: any) => (v instanceof Date ? v.toISOString() : v)

function matchWhere(row: Row, where: Row = {}): boolean {
  for (const [key, cond] of Object.entries(where || {})) {
    if (key === 'OR') { if (!(cond as Row[]).some((w) => matchWhere(row, w))) return false; continue }
    if (key === 'AND') { if (!(cond as Row[]).every((w) => matchWhere(row, w))) return false; continue }
    if (key === 'NOT') { if (matchWhere(row, cond as Row)) return false; continue }
    const val = row[key]
    if (cond !== null && typeof cond === 'object' && !(cond instanceof Date) && !Array.isArray(cond)) {
      for (const [op, raw] of Object.entries(cond as Row)) {
        const c = norm(raw)
        if (op === 'contains' && !String(val ?? '').toLowerCase().includes(String(c).toLowerCase())) return false
        else if (op === 'startsWith' && !String(val ?? '').startsWith(String(c))) return false
        else if (op === 'equals' && val !== c) return false
        else if (op === 'not' && val === c) return false
        else if (op === 'in' && !(c as any[]).includes(val)) return false
        else if (op === 'notIn' && (c as any[]).includes(val)) return false
        else if (op === 'gt' && !(val > c)) return false
        else if (op === 'gte' && !(val >= c)) return false
        else if (op === 'lt' && !(val < c)) return false
        else if (op === 'lte' && !(val <= c)) return false
      }
    } else if (val !== norm(cond)) return false
  }
  return true
}
function applyOrder(rows: Row[], orderBy: any): Row[] {
  if (!orderBy) return rows
  const specs = Array.isArray(orderBy) ? orderBy : [orderBy]
  const sorted = [...rows]
  for (const spec of [...specs].reverse()) {
    const [field, dir] = Object.entries(spec)[0] as [string, string]
    sorted.sort((a, b) => {
      const cmp = (a[field] ?? '') < (b[field] ?? '') ? -1 : (a[field] ?? '') > (b[field] ?? '') ? 1 : 0
      return dir === 'desc' ? -cmp : cmp
    })
  }
  return sorted
}
function applySelect(row: Row, select: Row): Row {
  const o: Row = {}
  for (const [k, v] of Object.entries(select)) if (v === true) o[k] = row[k] ?? null
  return o
}
async function applyInclude(model: string, rows: Row[], include: Row, token?: string): Promise<Row[]> {
  for (const row of rows) {
    for (const [field, spec] of Object.entries(include)) {
      if (field === '_count') {
        const counts: Row = {}
        for (const rel of Object.keys((spec as Row).select || {})) {
          const many = MANY[model]?.[rel]
          if (many) counts[rel] = (await listAll(many[0], token)).filter((c) => c[many[1]] === row.id).length
        }
        row._count = counts
        continue
      }
      const sub = spec === true ? {} : (spec as Row)
      const one = ONE[model]?.[field]
      const many = MANY[model]?.[field]
      if (one) {
        let rel = row[one[1]] ? await getDoc(one[0], row[one[1]], token) : null
        if (rel && sub.include) rel = (await applyInclude(one[0], [rel], sub.include, token))[0]
        row[field] = rel
      } else if (many) {
        let children = (await listAll(many[0], token)).filter((c) => c[many[1]] === row.id)
        if (sub.where) children = children.filter((c) => matchWhere(c, sub.where))
        children = applyOrder(children, sub.orderBy)
        if (sub.take) children = children.slice(0, sub.take)
        if (sub.include) children = await applyInclude(many[0], children, sub.include, token)
        row[field] = children
      }
    }
  }
  return rows
}
function cleanData(data: Row, existing?: Row): Row {
  const o: Row = {}
  for (const [k, v] of Object.entries(data || {})) {
    if (v === undefined) continue
    if (v !== null && typeof v === 'object' && !(v instanceof Date) && !Array.isArray(v)) {
      if ('increment' in v) { o[k] = (existing?.[k] || 0) + v.increment; continue }
      if ('decrement' in v) { o[k] = (existing?.[k] || 0) - v.decrement; continue }
      if ('set' in v) { o[k] = v.set; continue }
    }
    o[k] = v
  }
  return o
}

function makeDelegate(model: string, token?: string): any {
  const self: any = {
    async findMany(args: Row = {}) {
      let rows = (await listAll(model, token)).filter((r) => matchWhere(r, args.where))
      rows = applyOrder(rows, args.orderBy)
      if (args.skip) rows = rows.slice(args.skip)
      if (args.take) rows = rows.slice(0, args.take)
      if (args.include) rows = await applyInclude(model, rows, args.include, token)
      if (args.select) rows = rows.map((r) => ({ ...applySelect(r, args.select), ...(r._count ? { _count: r._count } : {}) }))
      return rows
    },
    async findFirst(args: Row = {}) { return (await self.findMany({ ...args, take: 1 }))[0] || null },
    async findUnique(args: Row = {}) {
      const where = args.where || {}
      let row = where.id ? await getDoc(model, where.id, token)
        : (await listAll(model, token)).find((r) => matchWhere(r, where)) || null
      if (!row) return null
      if (args.include) row = (await applyInclude(model, [row], args.include, token))[0]
      if (args.select) row = applySelect(row, args.select)
      return row
    },
    async create(args: Row) {
      const data = cleanData(args.data)
      const id = data.id || cuid()
      const now = new Date().toISOString()
      const row = { createdAt: now, updatedAt: now, ...data, id }
      await fsFetch(`/${model}?documentId=${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ fields: toFsFields(row) }) }, token)
      let out: any = row
      if (args.include) out = (await applyInclude(model, [out], args.include, token))[0]
      if (args.select) out = applySelect(out, args.select)
      return out
    },
    async update(args: Row) {
      const existing = await self.findUnique({ where: args.where })
      if (!existing) throw new Error(`${model} record not found`)
      const row = { ...existing, ...cleanData(args.data, existing), id: existing.id, updatedAt: new Date().toISOString() }
      await fsFetch(`/${model}/${encodeURIComponent(existing.id)}`, { method: 'PATCH', body: JSON.stringify({ fields: toFsFields(row) }) }, token)
      let out: any = row
      if (args.include) out = (await applyInclude(model, [out], args.include, token))[0]
      if (args.select) out = applySelect(out, args.select)
      return out
    },
    async updateMany(args: Row = {}) {
      const rows = (await listAll(model, token)).filter((r) => matchWhere(r, args.where))
      for (const r of rows) await self.update({ where: { id: r.id }, data: args.data })
      return { count: rows.length }
    },
    async upsert(args: Row) {
      const existing = await self.findUnique({ where: args.where })
      if (existing) return self.update({ where: { id: existing.id }, data: args.update, include: args.include, select: args.select })
      return self.create({ data: { ...args.where, ...args.create }, include: args.include, select: args.select })
    },
    async delete(args: Row) {
      const existing = await self.findUnique({ where: args.where })
      if (!existing) throw new Error(`${model} record not found`)
      await fsFetch(`/${model}/${encodeURIComponent(existing.id)}`, { method: 'DELETE' }, token)
      return existing
    },
    async deleteMany(args: Row = {}) {
      const rows = (await listAll(model, token)).filter((r) => matchWhere(r, args.where))
      for (const r of rows) await fsFetch(`/${model}/${encodeURIComponent(r.id)}`, { method: 'DELETE' }, token)
      return { count: rows.length }
    },
    async count(args: Row = {}) {
      return (await listAll(model, token)).filter((r) => matchWhere(r, args.where)).length
    },
    async aggregate(args: Row = {}) {
      const rows = (await listAll(model, token)).filter((r) => matchWhere(r, args.where))
      const out: Row = {}
      if (args._sum) { out._sum = {}; for (const f of Object.keys(args._sum)) out._sum[f] = rows.reduce((s, r) => s + (Number(r[f]) || 0), 0) }
      if (args._avg) { out._avg = {}; for (const f of Object.keys(args._avg)) out._avg[f] = rows.length ? rows.reduce((s, r) => s + (Number(r[f]) || 0), 0) / rows.length : null }
      if (args._count) out._count = rows.length
      return out
    },
    async groupBy(args: Row = {}) {
      const rows = (await listAll(model, token)).filter((r) => matchWhere(r, args.where))
      const by: string[] = args.by || []
      const groups = new Map<string, Row[]>()
      for (const r of rows) {
        const key = by.map((f) => String(r[f] ?? '')).join('|')
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key)!.push(r)
      }
      return [...groups.values()].map((group) => {
        const out: Row = {}
        for (const f of by) out[f] = group[0][f]
        if (args._sum) { out._sum = {}; for (const f of Object.keys(args._sum)) out._sum[f] = group.reduce((s, r) => s + (Number(r[f]) || 0), 0) }
        if (args._count) out._count = group.length
        return out
      })
    },
  }
  return self
}

const MODELS = ['user','businessProfile','setting','category','product','mobileInventory','imeiHistory','warranty','supplier','supplierTransaction','supplierPayment','customer','customerTransaction','customerPayment','purchase','purchaseItem','sale','saleItem','installmentContract','installmentSchedule','installmentPayment','expenseCategory','expense','return','returnItem','stockMovement','cashAccount','cashTransaction','tax','additionalCharge','employee','employeeAttendance','notification','auditLog','backup']

function makeClient(token?: string): any {
  const client: Row = {}
  for (const m of MODELS) client[m] = makeDelegate(m, token)
  // Same writes in the same order, against Firestore.
  client.$transaction = async (fn: (tx: any) => Promise<any>) => fn(client)
  return client
}

export function dbWithToken(token: string) { return makeClient(token) }
export const db: any = makeClient()
