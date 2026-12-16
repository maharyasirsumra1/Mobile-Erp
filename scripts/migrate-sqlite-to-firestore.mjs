#!/usr/bin/env node
// Migrate Mobile Shop ERP SQLite data to Firestore (project mobile-erp-cf6e3).
// Dry-run (default):  node scripts/migrate-sqlite-to-firestore.mjs /path/custom.db
// Apply:              FIREBASE_ID_TOKEN=<signed-in user ID token> node scripts/migrate-sqlite-to-firestore.mjs /path/custom.db --apply
// The ID token is read from the environment only; never paste passwords here.
// User password hashes are never uploaded.
import { execFileSync } from 'node:child_process'

const dbPath = process.argv[2]
const apply = process.argv.includes('--apply')
if (!dbPath) { console.error('Usage: migrate-sqlite-to-firestore.mjs /path/custom.db [--apply]'); process.exit(1) }

const MODELS = { User:'user', BusinessProfile:'businessProfile', Setting:'setting', Category:'category', Product:'product', MobileInventory:'mobileInventory', ImeiHistory:'imeiHistory', Warranty:'warranty', Supplier:'supplier', SupplierTransaction:'supplierTransaction', SupplierPayment:'supplierPayment', Customer:'customer', CustomerTransaction:'customerTransaction', CustomerPayment:'customerPayment', Purchase:'purchase', PurchaseItem:'purchaseItem', Sale:'sale', SaleItem:'saleItem', InstallmentContract:'installmentContract', InstallmentSchedule:'installmentSchedule', InstallmentPayment:'installmentPayment', ExpenseCategory:'expenseCategory', Expense:'expense', Return:'return', ReturnItem:'returnItem', StockMovement:'stockMovement', CashAccount:'cashAccount', CashTransaction:'cashTransaction', Tax:'tax', AdditionalCharge:'additionalCharge', Employee:'employee', EmployeeAttendance:'employeeAttendance', Notification:'notification', AuditLog:'auditLog', Backup:'backup' }
const MONEY = { Sale:['totalAmount','paidAmount'], Purchase:['totalCost','paidAmount'], CustomerPayment:['amount'], SupplierPayment:['amount'], Expense:['amount'], InstallmentContract:['totalAmount','remainingAmount'], CashAccount:['currentBalance'] }

const py = `
import sqlite3, json, sys
c=sqlite3.connect('file:'+sys.argv[1]+'?mode=ro',uri=True); c.row_factory=sqlite3.Row
out={}
for (t,) in c.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'"):
    out[t]=[dict(r) for r in c.execute(f'select * from "{t}"')]
print(json.dumps(out))
`
const data = JSON.parse(execFileSync('python3', ['-c', py, dbPath], { maxBuffer: 64*1024*1024 }).toString())

let total = 0
for (const [table, rows] of Object.entries(data).sort()) {
  if (!MODELS[table]) continue
  total += rows.length
  const sums = (MONEY[table]||[]).map(f => `${f}=${rows.reduce((s,r)=>s+(Number(r[f])||0),0)}`).join(' ')
  console.log(`${table} -> ${MODELS[table]}: ${rows.length}${sums ? '  ' + sums : ''}`)
}
console.log(`TOTAL records: ${total}`)
if (!apply) { console.log('DRY-RUN only. Re-run with --apply and FIREBASE_ID_TOKEN set to upload.'); process.exit(0) }

const token = process.env.FIREBASE_ID_TOKEN
if (!token) { console.error('FIREBASE_ID_TOKEN env is required for --apply (signed-in owner ID token).'); process.exit(1) }
const BASE = 'https://firestore.googleapis.com/v1/projects/mobile-erp-cf6e3/databases/(default)/documents'
const isBool = k => /^(is|active$)/.test(k)
const isDate = k => /(At|Date)$/.test(k) || k === 'date'
function val(k, v) {
  if (v === null || v === undefined) return { nullValue: null }
  if (isBool(k) && (v === 0 || v === 1)) return { booleanValue: !!v }
  if (isDate(k) && typeof v === 'number') return { timestampValue: new Date(v).toISOString() }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  return { stringValue: String(v) }
}
let uploaded = 0
for (const [table, rows] of Object.entries(data)) {
  const collection = MODELS[table]; if (!collection) continue
  for (const row of rows) {
    const { password, ...rest } = row // never upload password hashes
    const fields = {}; for (const [k,v] of Object.entries(rest)) fields[k] = val(k,v)
    const res = await fetch(`${BASE}/${collection}/${encodeURIComponent(row.id)}`, {
      method: 'PATCH', headers: { 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
      body: JSON.stringify({ fields }),
    })
    if (!res.ok) { console.error(`FAILED ${collection}/${row.id}: ${res.status} ${await res.text()}`); process.exit(1) }
    uploaded++
  }
  if (rows.length) console.log(`uploaded ${collection}: ${rows.length}`)
}
console.log(`DONE uploaded: ${uploaded}`)
