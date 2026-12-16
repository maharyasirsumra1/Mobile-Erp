// Pakistan time helpers. Vercel servers run in UTC and the desktop
// runs in local time; without this, "today" totals differ between
// website and desktop. All shop day/month boundaries use Asia/Karachi.
export const SHOP_TZ = 'Asia/Karachi'
const OFFSET_MS = 5 * 60 * 60 * 1000 // PKT is UTC+5, no DST

function pktParts(d: Date) {
  const p = new Date(d.getTime() + OFFSET_MS)
  return { y: p.getUTCFullYear(), m: p.getUTCMonth(), day: p.getUTCDate() }
}
export function startOfDayPKT(d: Date = new Date()): Date {
  const { y, m, day } = pktParts(d)
  return new Date(Date.UTC(y, m, day) - OFFSET_MS)
}
export function endOfDayPKT(d: Date = new Date()): Date {
  return new Date(startOfDayPKT(d).getTime() + 86400000 - 1)
}
export function startOfMonthPKT(d: Date = new Date()): Date {
  const { y, m } = pktParts(d)
  return new Date(Date.UTC(y, m, 1) - OFFSET_MS)
}
export function startOfYearPKT(d: Date = new Date()): Date {
  const { y } = pktParts(d)
  return new Date(Date.UTC(y, 0, 1) - OFFSET_MS)
}
export function addDaysPKT(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86400000)
}
// yyyy-mm-dd for <input type="date"> in Pakistan time (toISOString is
// UTC, so before 5am PKT it showed yesterday).
export function dateInputValue(d: Date = new Date()): string {
  const { y, m, day } = pktParts(d)
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function startOfWeekPKT(d: Date = new Date()): Date {
  const start = startOfDayPKT(d)
  const pktDay = new Date(start.getTime() + OFFSET_MS).getUTCDay()
  return new Date(start.getTime() - pktDay * 86400000)
}
