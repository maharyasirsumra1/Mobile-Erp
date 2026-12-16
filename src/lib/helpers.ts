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

export function formatCurrency(amount: number, symbol = 'Rs.'): string {
  if (isNaN(amount)) return `${symbol} 0`
  return `${symbol} ${amount.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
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
