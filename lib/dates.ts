const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y || 1970, (m || 1) - 1, d || 1)
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = parseISODate(value)
  return !Number.isNaN(d.getTime()) && toISODate(d) === value
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

// 0 = Monday ... 6 = Sunday
export function weekdayIndex(iso: string): number {
  return (parseISODate(iso).getDay() + 6) % 7
}

export function startOfWeek(iso: string): string {
  return addDays(iso, -weekdayIndex(iso))
}

export function weekDates(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
}

export function dateRange(fromISO: string, toISO: string): string[] {
  const out: string[] = []
  let cursor = fromISO
  while (cursor <= toISO) {
    out.push(cursor)
    cursor = addDays(cursor, 1)
  }
  return out
}

export function formatDateShort(iso: string): string {
  const d = parseISODate(iso)
  return `${WEEKDAY_SHORT[weekdayIndex(iso)]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`
}

export function formatDateMedium(iso: string): string {
  const d = parseISODate(iso)
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

export function formatDateLong(iso: string): string {
  const d = parseISODate(iso)
  return `${WEEKDAY_SHORT[weekdayIndex(iso)]}, ${MONTH_FULL[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

export function formatWeekRange(weekStart: string): string {
  const s = parseISODate(weekStart)
  const e = parseISODate(addDays(weekStart, 6))
  if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
    return `${MONTH_SHORT[s.getMonth()]} ${s.getDate()} – ${e.getDate()}`
  }
  return `${MONTH_SHORT[s.getMonth()]} ${s.getDate()} – ${MONTH_SHORT[e.getMonth()]} ${e.getDate()}`
}

export function formatMonthLabel(year: number, month: number): string {
  return `${MONTH_FULL[month]} ${year}`
}

export function weekdayShort(index: number): string {
  return WEEKDAY_SHORT[((index % 7) + 7) % 7]
}

export function monthShort(index: number): string {
  return MONTH_SHORT[index]
}
