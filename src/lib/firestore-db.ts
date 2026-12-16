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


// Schema defaults/types (from prisma/schema.prisma) so records created
// through Firestore look exactly like the original SQLite records.
const DEFAULTS: Record<string, Row> = {"user": {"role": "ADMIN", "active": true, "lastLoginAt": null}, "businessProfile": {"id": "default", "shopName": "Al Madina Mobile Shop", "ownerName": null, "address": "Chubara Road Layyah, Pakistan", "phone": "03262630381", "whatsapp": null, "email": null, "logo": null, "currency": "PKR", "currencySymbol": "Rs.", "taxRate": 0, "taxType": "PERCENTAGE", "lateFeeType": "FIXED", "lateFeeValue": 0, "lateFeeGraceDays": 0, "lowStockLimit": 5, "defaultPaymentMethod": "CASH", "installmentMarkup": 0, "markup3Months": 0, "markup6Months": 0, "markup9Months": 0, "markup12Months": 0, "markup18Months": 0, "markup24Months": 0, "receiptFooter": null, "invoicePrefixSale": "SALE-", "invoicePrefixPurchase": "PUR-", "invoicePrefixInstallment": "INS-", "invoicePrefixReceipt": "REC-", "invoicePrefixReturn": "RET-"}, "setting": {}, "category": {"description": null}, "product": {"sku": null, "barcode": null, "categoryId": null, "productType": "ACCESSORY", "brand": null, "model": null, "variant": null, "ram": null, "storage": null, "color": null, "purchasePrice": 0, "landedCost": 0, "retailPrice": 0, "wholesalePrice": 0, "minPrice": 0, "installmentPrice": 0, "quantity": 0, "minStock": 5, "unit": "piece", "isActive": true}, "mobileInventory": {"productId": null, "variant": null, "ram": null, "storage": null, "color": null, "imei2": null, "serialNumber": null, "ptaStatus": "PENDING", "simInfo": null, "condition": "NEW", "conditionGrade": null, "warrantyType": null, "warrantyStart": null, "warrantyEnd": null, "warrantyMonths": null, "boxAccessories": null, "batteryHealth": null, "previousOwner": null, "purchaseSource": null, "purchasePrice": 0, "additionalCost": 0, "repairCost": 0, "landedCost": 0, "sellingPrice": 0, "minSellingPrice": 0, "discountLimit": 0, "status": "AVAILABLE", "location": null, "notes": null, "purchaseId": null, "purchaseItemId": null, "supplierId": null, "saleId": null, "saleItemId": null, "customerId": null, "purchaseDate": null, "saleDate": null}, "imeiHistory": {"description": null, "amount": null, "reference": null, "userId": null}, "warranty": {"isActive": true, "notes": null}, "supplier": {"companyName": null, "phone": null, "whatsapp": null, "email": null, "address": null, "cnic": null, "notes": null, "openingBalance": 0}, "supplierTransaction": {"reference": null, "description": null}, "supplierPayment": {"purchaseId": null, "paymentMethod": "CASH", "accountType": "CASH", "reference": null, "notes": null}, "customer": {"fatherName": null, "cnic": null, "phone": null, "alternatePhone": null, "whatsapp": null, "email": null, "address": null, "customerType": "REGULAR", "openingBalance": 0, "notes": null}, "customerTransaction": {"reference": null, "description": null}, "customerPayment": {"saleId": null, "installmentContractId": null, "paymentMethod": "CASH", "accountType": "CASH", "reference": null, "notes": null}, "purchase": {"paymentType": "CASH", "subtotal": 0, "tax": 0, "discount": 0, "deliveryCharges": 0, "otherCharges": 0, "totalCost": 0, "paidAmount": 0, "remainingBalance": 0, "notes": null}, "purchaseItem": {"productId": null, "brand": null, "model": null, "variant": null, "ram": null, "storage": null, "color": null, "imei1": null, "imei2": null, "serialNumber": null, "ptaStatus": "PENDING", "condition": "NEW", "quantity": 1, "additionalCost": 0, "repairCost": 0, "landedCost": 0, "sellingPrice": 0, "warrantyMonths": null}, "sale": {"customerId": null, "customerPhone": null, "customerCnic": null, "customerAddress": null, "saleType": "CASH", "subtotal": 0, "discount": 0, "tax": 0, "serviceCharges": 0, "deliveryCharges": 0, "otherCharges": 0, "totalAmount": 0, "paidAmount": 0, "remainingAmount": 0, "paymentMethod": "CASH", "accountType": "CASH", "cashierId": null, "employeeId": null, "status": "COMPLETED", "notes": null}, "saleItem": {"productId": null, "imei": null, "quantity": 1, "discount": 0, "tax": 0, "costPrice": 0, "isImeiTracked": false}, "installmentContract": {"mobileId": null, "imei": null, "advancePayment": 0, "frequency": "MONTHLY", "customDays": null, "dueDay": null, "endDate": null, "completionDate": null, "status": "ACTIVE", "lateFeeType": "FIXED", "lateFeeValue": 0, "processingFee": 0, "documentationFee": 0, "deliveryFee": 0, "otherCharges": 0, "notes": null}, "installmentSchedule": {"paidAmount": 0, "lateFee": 0, "totalDue": 0, "status": "UPCOMING", "paidDate": null, "notes": null}, "installmentPayment": {"scheduleId": null, "lateFee": 0, "paymentMethod": "CASH", "accountType": "CASH", "collectedById": null, "reference": null, "notes": null}, "expenseCategory": {"description": null}, "expense": {"paymentMethod": "CASH", "accountType": "CASH", "description": null, "attachment": null, "userId": null}, "return": {"customerId": null, "returnType": "FULL", "refundAmount": 0, "exchangeMobileId": null, "exchangeValue": 0, "newMobileId": null, "newValue": 0, "additionalPayment": 0, "reason": null}, "returnItem": {"saleItemId": null, "mobileId": null, "quantity": 1, "returnReason": null}, "stockMovement": {"productId": null, "mobileId": null, "quantity": 0, "previousQty": 0, "newQty": 0, "reason": null, "reference": null, "userId": null}, "cashAccount": {"accountType": "CASH", "openingBalance": 0, "currentBalance": 0, "isActive": true}, "cashTransaction": {"reference": null, "description": null}, "tax": {"type": "PERCENTAGE", "appliesTo": "SALE", "isActive": true}, "additionalCharge": {"amount": 0, "type": "FIXED", "appliesTo": "SALE", "isActive": true}, "employee": {"phone": null, "cnic": null, "address": null, "jobRole": null, "salary": 0, "commissionRate": 0, "status": "ACTIVE"}, "employeeAttendance": {"checkIn": null, "checkOut": null, "status": "PRESENT", "notes": null}, "notification": {"priority": "INFO", "isRead": false, "referenceId": null, "referenceType": null}, "auditLog": {"userId": null, "userName": null, "entity": null, "entityId": null, "oldValue": null, "newValue": null, "description": null, "ipAddress": null}, "backup": {"backupType": "MANUAL", "status": "SUCCESS", "notes": null}}
const DATE_FIELDS: Record<string, string[]> = {"user": ["lastLoginAt", "createdAt", "updatedAt"], "businessProfile": ["createdAt", "updatedAt"], "setting": [], "category": ["createdAt"], "product": ["createdAt", "updatedAt"], "mobileInventory": ["warrantyStart", "warrantyEnd", "purchaseDate", "saleDate", "createdAt", "updatedAt"], "imeiHistory": ["createdAt"], "warranty": ["startDate", "endDate", "createdAt"], "supplier": ["createdAt", "updatedAt"], "supplierTransaction": ["date", "createdAt"], "supplierPayment": ["date", "createdAt"], "customer": ["createdAt", "updatedAt"], "customerTransaction": ["date", "createdAt"], "customerPayment": ["date", "createdAt"], "purchase": ["date", "createdAt", "updatedAt"], "purchaseItem": [], "sale": ["date", "createdAt", "updatedAt"], "saleItem": [], "installmentContract": ["startDate", "endDate", "completionDate", "createdAt", "updatedAt"], "installmentSchedule": ["dueDate", "paidDate", "createdAt", "updatedAt"], "installmentPayment": ["date", "createdAt"], "expenseCategory": ["createdAt"], "expense": ["date", "createdAt"], "return": ["date", "createdAt"], "returnItem": [], "stockMovement": ["date", "createdAt"], "cashAccount": ["createdAt", "updatedAt"], "cashTransaction": ["date", "createdAt"], "tax": ["createdAt"], "additionalCharge": ["createdAt"], "employee": ["joiningDate", "createdAt", "updatedAt"], "employeeAttendance": ["date", "checkIn", "checkOut", "createdAt"], "notification": ["createdAt"], "auditLog": ["createdAt"], "backup": ["createdAt"]}
const NUM_FIELDS: Record<string, string[]> = {"user": [], "businessProfile": ["taxRate", "lateFeeValue", "lateFeeGraceDays", "lowStockLimit", "installmentMarkup", "markup3Months", "markup6Months", "markup9Months", "markup12Months", "markup18Months", "markup24Months"], "setting": [], "category": [], "product": ["purchasePrice", "landedCost", "retailPrice", "wholesalePrice", "minPrice", "installmentPrice", "quantity", "minStock"], "mobileInventory": ["warrantyMonths", "purchasePrice", "additionalCost", "repairCost", "landedCost", "sellingPrice", "minSellingPrice", "discountLimit"], "imeiHistory": ["amount"], "warranty": ["months"], "supplier": ["openingBalance"], "supplierTransaction": ["amount", "balanceAfter"], "supplierPayment": ["amount"], "customer": ["openingBalance"], "customerTransaction": ["amount", "balanceAfter"], "customerPayment": ["amount"], "purchase": ["subtotal", "tax", "discount", "deliveryCharges", "otherCharges", "totalCost", "paidAmount", "remainingBalance"], "purchaseItem": ["quantity", "purchasePrice", "additionalCost", "repairCost", "landedCost", "sellingPrice", "warrantyMonths"], "sale": ["subtotal", "discount", "tax", "serviceCharges", "deliveryCharges", "otherCharges", "totalAmount", "paidAmount", "remainingAmount"], "saleItem": ["quantity", "unitPrice", "discount", "tax", "total", "costPrice"], "installmentContract": ["totalAmount", "advancePayment", "remainingAmount", "installmentAmount", "customDays", "numberOfInstallments", "dueDay", "lateFeeValue", "processingFee", "documentationFee", "deliveryFee", "otherCharges"], "installmentSchedule": ["installmentNumber", "amount", "paidAmount", "lateFee", "totalDue"], "installmentPayment": ["amount", "lateFee", "totalPaid"], "expenseCategory": [], "expense": ["amount"], "return": ["refundAmount", "exchangeValue", "newValue", "additionalPayment"], "returnItem": ["quantity", "refundAmount"], "stockMovement": ["quantity", "previousQty", "newQty"], "cashAccount": ["openingBalance", "currentBalance"], "cashTransaction": ["amount", "balanceAfter"], "tax": ["rate"], "additionalCharge": ["amount"], "employee": ["salary", "commissionRate"], "employeeAttendance": [], "notification": [], "auditLog": [], "backup": ["fileSize"]}
const BOOL_FIELDS: Record<string, string[]> = {"user": ["active"], "businessProfile": [], "setting": [], "category": [], "product": ["isActive"], "mobileInventory": [], "imeiHistory": [], "warranty": ["isActive"], "supplier": [], "supplierTransaction": [], "supplierPayment": [], "customer": [], "customerTransaction": [], "customerPayment": [], "purchase": [], "purchaseItem": [], "sale": [], "saleItem": ["isImeiTracked"], "installmentContract": [], "installmentSchedule": [], "installmentPayment": [], "expenseCategory": [], "expense": [], "return": [], "returnItem": [], "stockMovement": [], "cashAccount": ["isActive"], "cashTransaction": [], "tax": ["isActive"], "additionalCharge": ["isActive"], "employee": [], "employeeAttendance": [], "notification": ["isRead"], "auditLog": [], "backup": []}
const UNIQUE_FIELDS: Record<string, string[]> = {"user": ["email"], "businessProfile": [], "setting": ["key"], "category": ["name"], "product": ["sku"], "mobileInventory": ["imei1"], "imeiHistory": [], "warranty": [], "supplier": [], "supplierTransaction": [], "supplierPayment": [], "customer": [], "customerTransaction": [], "customerPayment": [], "purchase": ["invoiceNumber"], "purchaseItem": [], "sale": ["invoiceNumber"], "saleItem": [], "installmentContract": ["contractNumber"], "installmentSchedule": [], "installmentPayment": ["receiptNumber"], "expenseCategory": ["name"], "expense": [], "return": ["returnNumber"], "returnItem": [], "stockMovement": [], "cashAccount": ["name"], "cashTransaction": [], "tax": [], "additionalCharge": [], "employee": [], "employeeAttendance": [], "notification": [], "auditLog": [], "backup": []}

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
      store.set('mserp_idtoken', data.id_token, { httpOnly: true, secure: !!process.env.VERCEL, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/' })
      if (data.refresh_token) store.set('mserp_refresh', data.refresh_token, { httpOnly: true, secure: !!process.env.VERCEL, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/' })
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
  if (init.method && init.method !== 'GET') {
    const coll = path.split('?')[0].split('/').filter(Boolean)[0]
    if (coll) invalidateCollection(coll)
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
// Desktop speed: every screen used to re-download whole collections from
// Firestore (Pakistan -> Google latency on each), and relations fetched
// per row. Collections are cached briefly on the local server and
// duplicate in-flight downloads merged; any write invalidates its
// collection immediately, so data stays in sync.
const listCache = new Map<string, { at: number; rows: Row[] }>()
const listInflight = new Map<string, Promise<Row[]>>()
const LIST_TTL = 10_000
export function invalidateCollection(collection: string) { listCache.delete(collection) }
async function listAllRaw(collection: string, token?: string): Promise<Row[]> {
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
async function listAll(collection: string, token?: string): Promise<Row[]> {
  const hit = listCache.get(collection)
  if (hit && Date.now() - hit.at < LIST_TTL) return structuredClone(hit.rows)
  let pending = listInflight.get(collection)
  if (!pending) {
    pending = listAllRaw(collection, token).then((rows) => {
      listCache.set(collection, { at: Date.now(), rows })
      return rows
    }).finally(() => listInflight.delete(collection))
    listInflight.set(collection, pending)
  }
  return structuredClone(await pending)
}
async function getDoc(collection: string, id: string, token?: string): Promise<Row | null> {
  const data = await fsFetch(`/${collection}/${encodeURIComponent(id)}`, {}, token)
  return data ? docToRow(data) : null
}
const cuid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12)
const norm = (v: any) => (v instanceof Date ? v.toISOString() : typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00+05:00').toISOString() : v)
const eq = (a: any, b: any) => a === b || (a != null && b != null && String(a) === String(b) && (typeof a === 'number' || typeof b === 'number'))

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
        else if (op === 'equals' && !eq(val, c)) return false
        else if (op === 'not' && (c !== null && typeof c === 'object' ? matchWhere({ [key]: val }, { [key]: c }) : eq(val, c))) return false
        else if (op === 'in' && !(c as any[]).some((x) => eq(val, norm(x)))) return false
        else if (op === 'notIn' && (c as any[]).includes(val)) return false
        else if (op === 'gt' && !(val > c)) return false
        else if (op === 'gte' && !(val >= c)) return false
        else if (op === 'lt' && !(val < c)) return false
        else if (op === 'lte' && !(val <= c)) return false
      }
    } else if (!eq(val, norm(cond))) return false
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
  for (const [k, v] of Object.entries(select)) {
    if (v === true) o[k] = row[k] ?? null
    else if (v && typeof v === 'object' && row[k] !== undefined) o[k] = row[k]
  }
  return o
}
async function applySelectRelations(model: string, rows: Row[], select: Row, token?: string): Promise<Row[]> {
  const include: Row = {}
  for (const [k, v] of Object.entries(select || {})) {
    if (k === '_count' || (v && typeof v === 'object')) include[k] = v
  }
  if (Object.keys(include).length) rows = await applyInclude(model, rows, include, token)
  return rows.map((r) => applySelect(r, select))
}
async function applyInclude(model: string, rows: Row[], include: Row, token?: string): Promise<Row[]> {
  // Batched relations: each related collection is downloaded ONCE for all
  // rows (in parallel), not once per row. This was the main desktop
  // slowdown: sequential per-row Firestore calls from Pakistan.
  await Promise.all(Object.entries(include).map(async ([field, spec]) => {
    if (field === '_count') {
      const rels = Object.keys((spec as Row).select || {})
      const lists = await Promise.all(rels.map(async (rel) => {
        const many = MANY[model]?.[rel]
        return many ? { rel, many, all: await listAll(many[0], token) } : null
      }))
      for (const row of rows) {
        row._count = row._count || {}
        for (const item of lists) if (item) row._count[item.rel] = item.all.filter((c) => c[item.many[1]] === row.id).length
      }
      return
    }
    const sub = spec === true ? {} : (spec as Row)
    const one = ONE[model]?.[field]
    const many = MANY[model]?.[field]
    if (one) {
      const all = await listAll(one[0], token)
      const byId = new Map(all.map((r) => [r.id, r]))
      const rels: Row[] = []
      for (const row of rows) {
        const rel = row[one[1]] ? byId.get(row[one[1]]) || null : null
        row[field] = rel ? structuredClone(rel) : null
        if (row[field]) rels.push(row[field])
      }
      if (rels.length && sub.include) await applyInclude(one[0], rels, sub.include, token)
      if (rels.length && sub.select) {
        const selected = await applySelectRelations(one[0], rels, sub.select, token)
        let i = 0
        for (const row of rows) if (row[field]) row[field] = selected[i++]
      }
    } else if (many) {
      const all = await listAll(many[0], token)
      const grouped = new Map<string, Row[]>()
      for (const child of all) {
        const key = String(child[many[1]] ?? '')
        if (!grouped.has(key)) grouped.set(key, [])
        grouped.get(key)!.push(child)
      }
      const flat: Row[] = []
      for (const row of rows) {
        let children = structuredClone(grouped.get(String(row.id)) || [])
        if (sub.where) children = children.filter((c) => matchWhere(c, sub.where))
        children = applyOrder(children, sub.orderBy)
        if (sub.take) children = children.slice(0, sub.take)
        row[field] = children
        flat.push(...children)
      }
      if (flat.length && sub.include) await applyInclude(many[0], flat, sub.include, token)
      if (flat.length && sub.select) {
        const selected = await applySelectRelations(many[0], flat, sub.select, token)
        let i = 0
        for (const row of rows) row[field] = row[field].map(() => selected[i++])
      }
    }
  }))
  return rows
}
function cleanData(data: Row, existing?: Row, model?: string): Row {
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
  if (model) {
    for (const f of DATE_FIELDS[model] || []) {
      const v = o[f]
      if (typeof v === 'string' && v) {
        // Date-only values mean that calendar day in Pakistan time.
        const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00+05:00') : new Date(v)
        if (!isNaN(d.getTime())) o[f] = d.toISOString()
      } else if (v instanceof Date) o[f] = v.toISOString()
    }
    for (const f of NUM_FIELDS[model] || []) {
      if (o[f] !== undefined && o[f] !== null && o[f] !== '') { const n = Number(o[f]); if (!isNaN(n)) o[f] = n }
      else if (o[f] === '') o[f] = null
    }
    for (const f of BOOL_FIELDS[model] || []) {
      if (o[f] === 'true') o[f] = true
      else if (o[f] === 'false') o[f] = false
    }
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
      if (args.select) rows = await applySelectRelations(model, rows, args.select, token)
      return rows
    },
    async findFirst(args: Row = {}) { return (await self.findMany({ ...args, take: 1 }))[0] || null },
    async findUnique(args: Row = {}) {
      const where = args.where || {}
      let row = where.id ? await getDoc(model, where.id, token)
        : (await listAll(model, token)).find((r) => matchWhere(r, where)) || null
      if (!row) return null
      if (args.include) row = (await applyInclude(model, [row], args.include, token))[0]
      if (args.select) row = (await applySelectRelations(model, [row], args.select, token))[0]
      return row
    },
    async create(args: Row) {
      const data = cleanData(args.data, undefined, model)
      const id = data.id || (DEFAULTS[model]?.id as string) || cuid()
      const now = new Date().toISOString()
      const row = { ...(DEFAULTS[model] || {}), createdAt: now, updatedAt: now, ...data, id }
      for (const f of UNIQUE_FIELDS[model] || []) {
        if (row[f] != null && row[f] !== '') {
          const clash = (await listAll(model, token)).some((r) => r.id !== id && String(r[f] ?? '') === String(row[f]))
          if (clash) throw new Error(`Unique constraint failed on ${model}.${f}`)
        }
      }
      await fsFetch(`/${model}?documentId=${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ fields: toFsFields(row) }) }, token)
      let out: any = row
      if (args.include) out = (await applyInclude(model, [out], args.include, token))[0]
      if (args.select) out = applySelect(out, args.select)
      return out
    },
    async createMany(args: Row) {
      const items: Row[] = Array.isArray(args.data) ? args.data : [args.data]
      const created: Row[] = []
      for (const item of items) {
        try { created.push(await self.create({ data: item })) }
        catch (e) { if (!args.skipDuplicates) throw e }
      }
      return { count: created.length }
    },
    async createManyAndReturn(args: Row) {
      const items: Row[] = Array.isArray(args.data) ? args.data : [args.data]
      const created: Row[] = []
      for (const item of items) created.push(await self.create({ data: item, include: args.include, select: args.select }))
      return created
    },
    async update(args: Row) {
      const existing = await self.findUnique({ where: args.where })
      if (!existing) throw new Error(`${model} record not found`)
      const row = { ...(DEFAULTS[model] || {}), ...existing, ...cleanData(args.data, existing, model), id: existing.id, updatedAt: new Date().toISOString() }
      for (const f of UNIQUE_FIELDS[model] || []) {
        if (row[f] != null && row[f] !== '' && row[f] !== existing[f]) {
          const clash = (await listAll(model, token)).some((r) => r.id !== existing.id && String(r[f] ?? '') === String(row[f]))
          if (clash) throw new Error(`Unique constraint failed on ${model}.${f}`)
        }
      }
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
      if (args._min) { out._min = {}; for (const f of Object.keys(args._min)) out._min[f] = rows.length ? Math.min(...rows.map((r) => Number(r[f]) || 0)) : null }
      if (args._max) { out._max = {}; for (const f of Object.keys(args._max)) out._max[f] = rows.length ? Math.max(...rows.map((r) => Number(r[f]) || 0)) : null }
      if (args._count) out._count = typeof args._count === 'object' ? Object.fromEntries(Object.keys(args._count).map((f) => [f, rows.filter((r) => r[f] != null).length])) : rows.length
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
      let grouped = [...groups.values()].map((group) => {
        const out: Row = {}
        for (const f of by) out[f] = group[0][f]
        if (args._sum) { out._sum = {}; for (const f of Object.keys(args._sum)) out._sum[f] = group.reduce((s, r) => s + (Number(r[f]) || 0), 0) }
        if (args._count) out._count = group.length
        return out
      })
      if (args.orderBy) {
        const specs = Array.isArray(args.orderBy) ? args.orderBy : [args.orderBy]
        for (const spec of [...specs].reverse()) {
          const [field, dirRaw] = Object.entries(spec)[0] as [string, any]
          const dir = typeof dirRaw === 'object' ? Object.values(dirRaw)[0] : dirRaw
          const sub = typeof dirRaw === 'object' ? Object.keys(dirRaw)[0] : null
          grouped.sort((a, b) => {
            const av = sub ? a[field]?.[sub] ?? 0 : a[field] ?? ''
            const bv = sub ? b[field]?.[sub] ?? 0 : b[field] ?? ''
            const cmp = av < bv ? -1 : av > bv ? 1 : 0
            return dir === 'desc' ? -cmp : cmp
          })
        }
      }
      if (args.skip) grouped = grouped.slice(args.skip)
      if (args.take) grouped = grouped.slice(0, args.take)
      return grouped
    },
  }
  return self
}

const MODELS = ['user','businessProfile','setting','category','product','mobileInventory','imeiHistory','warranty','supplier','supplierTransaction','supplierPayment','customer','customerTransaction','customerPayment','purchase','purchaseItem','sale','saleItem','installmentContract','installmentSchedule','installmentPayment','expenseCategory','expense','return','returnItem','stockMovement','cashAccount','cashTransaction','tax','additionalCharge','employee','employeeAttendance','notification','auditLog','backup']

function makeClient(token?: string): any {
  const client: Row = {}
  for (const m of MODELS) client[m] = makeDelegate(m, token)
  // Same writes in the same order, against Firestore.
  client.$transaction = async (fn: any) => (Array.isArray(fn) ? Promise.all(fn) : fn(client))
  return client
}

export function dbWithToken(token: string) { return makeClient(token) }
export const db: any = makeClient()
