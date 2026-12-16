// Mobile Shop ERP - Type definitions and helpers

export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK', label: 'Bank Transfer' },
  { value: 'CARD', label: 'Card' },
  { value: 'JAZZCASH', label: 'JazzCash' },
  { value: 'EASYPAISA', label: 'Easypaisa' },
  { value: 'ONLINE', label: 'Online Transfer' },
  { value: 'OTHER', label: 'Other' },
] as const

export const MOBILE_STATUS = [
  { value: 'AVAILABLE', label: 'Available', color: 'green' },
  { value: 'RESERVED', label: 'Reserved', color: 'yellow' },
  { value: 'SOLD', label: 'Sold', color: 'blue' },
  { value: 'INSTALLMENT', label: 'Installment', color: 'purple' },
  { value: 'RETURNED', label: 'Returned', color: 'orange' },
  { value: 'EXCHANGE', label: 'Exchange', color: 'cyan' },
  { value: 'DAMAGED', label: 'Damaged', color: 'red' },
  { value: 'REPAIR', label: 'Repair', color: 'amber' },
  { value: 'WARRANTY', label: 'Warranty', color: 'indigo' },
  { value: 'LOST', label: 'Lost', color: 'gray' },
] as const

export const INSTALLMENT_FREQUENCY = [
  { value: 'DAILY', label: 'Daily', days: 1 },
  { value: 'WEEKLY', label: 'Weekly', days: 7 },
  { value: 'BIWEEKLY', label: 'Bi-Weekly', days: 14 },
  { value: 'MONTHLY', label: 'Monthly', days: 30 },
  { value: 'CUSTOM', label: 'Custom', days: 0 },
] as const

export const INSTALLMENT_STATUS = [
  { value: 'UPCOMING', label: 'Upcoming', color: 'gray' },
  { value: 'DUE_SOON', label: 'Due Soon', color: 'yellow' },
  { value: 'DUE_TODAY', label: 'Due Today', color: 'orange' },
  { value: 'PAID', label: 'Paid', color: 'green' },
  { value: 'PARTIALLY_PAID', label: 'Partially Paid', color: 'amber' },
  { value: 'OVERDUE', label: 'Overdue', color: 'red' },
  { value: 'WAIVED', label: 'Waived', color: 'blue' },
  { value: 'CANCELLED', label: 'Cancelled', color: 'gray' },
] as const

export const USER_ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'SALESPERSON', label: 'Salesperson' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
  { value: 'CASHIER', label: 'Cashier' },
] as const

// Shop identity shown on every invoice / contract / bill.
export const SHOP = {
  name: 'Al Madina Mobile Shop',
  address: 'Chubara Road Layyah, Pakistan',
  phone: '03262630381',
} as const

// Currency is selectable by country in Settings and then applies all
// around the app (dashboard, POS, reports, receipts, contracts) — not
// only in one place. The chosen symbol is kept here + localStorage so
// every formatCurrency() call uses it without prop drilling.
export const COUNTRY_CURRENCIES = [
  { country: 'Pakistan', currency: 'PKR', symbol: 'Rs.' },
  { country: 'India', currency: 'INR', symbol: '₹' },
  { country: 'United States', currency: 'USD', symbol: '$' },
  { country: 'United Kingdom', currency: 'GBP', symbol: '£' },
  { country: 'Eurozone', currency: 'EUR', symbol: '€' },
  { country: 'UAE', currency: 'AED', symbol: 'د.إ' },
  { country: 'Saudi Arabia', currency: 'SAR', symbol: 'ر.س' },
  { country: 'Qatar', currency: 'QAR', symbol: 'ر.ق' },
  { country: 'Kuwait', currency: 'KWD', symbol: 'د.ك' },
  { country: 'Oman', currency: 'OMR', symbol: 'ر.ع.' },
  { country: 'Bahrain', currency: 'BHD', symbol: '.د.ب' },
  { country: 'Bangladesh', currency: 'BDT', symbol: '৳' },
  { country: 'Sri Lanka', currency: 'LKR', symbol: 'Rs' },
  { country: 'Nepal', currency: 'NPR', symbol: 'रू' },
  { country: 'Afghanistan', currency: 'AFN', symbol: '؋' },
  { country: 'China', currency: 'CNY', symbol: '¥' },
  { country: 'Japan', currency: 'JPY', symbol: '¥' },
  { country: 'Canada', currency: 'CAD', symbol: 'C$' },
  { country: 'Australia', currency: 'AUD', symbol: 'A$' },
  { country: 'Malaysia', currency: 'MYR', symbol: 'RM' },
  { country: 'Singapore', currency: 'SGD', symbol: 'S$' },
  { country: 'Turkey', currency: 'TRY', symbol: '₺' },
  { country: 'South Africa', currency: 'ZAR', symbol: 'R' },
] as const

let activeSymbol = 'Rs.'
if (typeof window !== 'undefined') {
  activeSymbol = window.localStorage.getItem('mserp_currency_symbol') || activeSymbol
}
export function getCurrencySymbol(): string { return activeSymbol }
export function setCurrencySymbol(symbol?: string | null) {
  if (!symbol || symbol === activeSymbol) return
  activeSymbol = symbol
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('mserp_currency_symbol', symbol)
    window.dispatchEvent(new CustomEvent('mserp-currency', { detail: symbol }))
  }
}

export function formatCurrency(amount: number, symbol: string = activeSymbol): string {
  if (isNaN(amount)) return `${symbol} 0`
  return `${symbol} ${amount.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

// Auto-generate a SKU wherever one is used (brand/model/name based).
export function generateSku(parts: Array<string | null | undefined>): string {
  const base = parts.filter(Boolean).join(' ').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 18) || 'ITEM'
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `${base}-${suffix}`
}

// Print / PDF that also works inside the desktop (Electron) app, where
// window.print() showed a blank preview. Desktop uses the native
// print / save-as-PDF dialog through the preload bridge.
export async function printDocument(filename = 'document.pdf', downloadPdf = false): Promise<boolean> {
  const api = typeof window !== 'undefined' ? (window as any).electronAPI : null
  if (api?.printDocument) {
    try { return await api.printDocument({ filename, downloadPdf }) } catch { return false }
  }
  window.print()
  return true
}

export { dateInputValue } from './datetime'

export function formatDate(date: Date | string | null): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' })
}

export function formatDateTime(date: Date | string | null): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleString('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getDaysBetween(start: Date, end: Date): number {
  const diff = end.getTime() - start.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  result.setMonth(result.getMonth() + months)
  return result
}

// Generate sequential invoice number with prefix
export function generateInvoiceNumber(prefix: string, lastNumber: string | null, padLength = 6): string {
  let nextNum = 1
  if (lastNumber) {
    const match = lastNumber.match(/(\d+)$/)
    if (match) nextNum = parseInt(match[1], 10) + 1
  }
  return `${prefix}${String(nextNum).padStart(padLength, '0')}`
}
