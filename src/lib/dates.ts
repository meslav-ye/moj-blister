const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export const WEEKDAYS_SHORT = ['pon', 'uto', 'sri', 'čet', 'pet', 'sub', 'ned'] as const
export const WEEKDAYS_LONG = [
  'ponedjeljak',
  'utorak',
  'srijeda',
  'četvrtak',
  'petak',
  'subota',
  'nedjelja',
] as const

export const MONTHS_LONG = [
  'siječanj',
  'veljača',
  'ožujak',
  'travanj',
  'svibanj',
  'lipanj',
  'srpanj',
  'kolovoz',
  'rujan',
  'listopad',
  'studeni',
  'prosinac',
] as const

export const MONTHS_GENITIVE = [
  'siječnja',
  'veljače',
  'ožujka',
  'travnja',
  'svibnja',
  'lipnja',
  'srpnja',
  'kolovoza',
  'rujna',
  'listopada',
  'studenoga',
  'prosinca',
] as const

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayLocal(now: Date = new Date()): string {
  return formatLocalDate(now)
}

export function parseLocalDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(iso: string, amount: number): string {
  const date = parseLocalDate(iso)
  date.setDate(date.getDate() + amount)
  return formatLocalDate(date)
}

export function diffDays(from: string, to: string): number {
  const start = parseLocalDate(from)
  const end = parseLocalDate(to)
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate())
  return Math.round((utcEnd - utcStart) / 86_400_000)
}

export function compareIsoDates(a: string, b: string): number {
  if (a === b) return 0
  return a < b ? -1 : 1
}

export function weekdayMondayIndex(iso: string): number {
  return (parseLocalDate(iso).getDay() + 6) % 7
}

export function weekdayShort(iso: string): string {
  return WEEKDAYS_SHORT[weekdayMondayIndex(iso)]
}

export function formatCroatianDate(iso: string): string {
  const date = parseLocalDate(iso)
  const weekday = WEEKDAYS_LONG[weekdayMondayIndex(iso)]
  const month = MONTHS_GENITIVE[date.getMonth()]
  return `${weekday}, ${date.getDate()}. ${month} ${date.getFullYear()}.`
}

export function formatCroatianDateShort(iso: string): string {
  const date = parseLocalDate(iso)
  return `${date.getDate()}. ${date.getMonth() + 1}. ${date.getFullYear()}.`
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  return `${MONTHS_LONG[monthIndex]} ${year}.`
}

export function formatLocalTime(isoDateTime: string): string {
  const date = new Date(isoDateTime)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

export function combineDateAndTime(isoDate: string, timeHHmm: string): string {
  const [hours, minutes] = timeHHmm.split(':').map(Number)
  const date = parseLocalDate(isoDate)
  date.setHours(hours, minutes, 0, 0)
  return date.toISOString()
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function currentTimeHHmm(now: Date = new Date()): string {
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function monthMatrix(year: number, monthIndex: number): Array<string | null> {
  const first = new Date(year, monthIndex, 1)
  const startPad = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cells: Array<string | null> = []
  for (let i = 0; i < startPad; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(formatLocalDate(new Date(year, monthIndex, day)))
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function shiftMonth(year: number, monthIndex: number, delta: number): { year: number; monthIndex: number } {
  const date = new Date(year, monthIndex + delta, 1)
  return { year: date.getFullYear(), monthIndex: date.getMonth() }
}
