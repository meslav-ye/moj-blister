import { addDays, compareIsoDates, diffDays } from './dates'
import { pillKindFor } from './defaults'
import type {
  BlisterCycle,
  DayResolution,
  IntakeLog,
  PillView,
  PillVisualStatus,
  ScheduleSegment,
} from './types'

export function sortedSegments(segments: ScheduleSegment[]): ScheduleSegment[] {
  return [...segments].sort((a, b) => compareIsoDates(a.fromDate, b.fromDate))
}

export function activeSegment(blister: BlisterCycle, date: string): ScheduleSegment | null {
  const segments = sortedSegments(blister.segments)
  let current: ScheduleSegment | null = null
  for (const segment of segments) {
    if (compareIsoDates(segment.fromDate, date) <= 0) current = segment
    else break
  }
  return current
}

export function resolveDate(blister: BlisterCycle | null, date: string): DayResolution {
  if (!blister) return { type: 'no_blister' }
  if (compareIsoDates(date, blister.startDate) < 0) return { type: 'before_tracking' }

  const segment = activeSegment(blister, date)
  if (!segment) return { type: 'before_tracking' }

  const offset = diffDays(segment.fromDate, date)
  const pillNumber = segment.startingPill + offset
  const total = blister.config.totalPills

  if (pillNumber < 1) return { type: 'before_tracking' }
  if (pillNumber <= total) {
    return {
      type: 'pill',
      pillNumber,
      pillKind: pillKindFor(blister.config, pillNumber),
    }
  }

  const extra = pillNumber - total
  if (extra <= blister.config.pauseDays) {
    return {
      type: 'pause',
      pauseIndex: extra,
      pauseTotal: blister.config.pauseDays,
    }
  }
  return { type: 'cycle_complete' }
}

export function dateForPill(blister: BlisterCycle, pillNumber: number): string {
  const segments = sortedSegments(blister.segments)
  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i]
    const next = segments[i + 1]
    const offset = pillNumber - segment.startingPill
    if (offset < 0) continue
    const date = addDays(segment.fromDate, offset)
    if (next && compareIsoDates(date, next.fromDate) >= 0) continue
    if (pillNumber <= blister.config.totalPills) return date
  }

  const first = segments[0]
  return addDays(first.fromDate, pillNumber - first.startingPill)
}

export function findLog(
  logs: IntakeLog[],
  blisterId: string,
  pillNumber: number,
): IntakeLog | null {
  return logs.find((log) => log.blisterId === blisterId && log.pillNumber === pillNumber) ?? null
}

export function visualStatusForPill(
  blister: BlisterCycle,
  pillNumber: number,
  today: string,
  logs: IntakeLog[],
): PillVisualStatus {
  const log = findLog(logs, blister.id, pillNumber)
  if (log?.status === 'taken') return 'taken'
  if (log?.status === 'missed') return 'missed'

  const firstStartPill = sortedSegments(blister.segments)[0]?.startingPill ?? blister.startingPill
  if (pillNumber < firstStartPill) return 'before_tracking'

  const date = dateForPill(blister, pillNumber)
  if (compareIsoDates(date, today) > 0) return 'future'
  if (date === today) return 'today'
  return 'unrecorded'
}

export function buildPillViews(
  blister: BlisterCycle,
  today: string,
  logs: IntakeLog[],
): PillView[] {
  const todayResolution = resolveDate(blister, today)
  const todayPill = todayResolution.type === 'pill' ? todayResolution.pillNumber : null

  return Array.from({ length: blister.config.totalPills }, (_, index) => {
    const pillNumber = index + 1
    return {
      pillNumber,
      pillKind: pillKindFor(blister.config, pillNumber),
      date: dateForPill(blister, pillNumber),
      visualStatus: visualStatusForPill(blister, pillNumber, today, logs),
      log: findLog(logs, blister.id, pillNumber),
      isToday: todayPill === pillNumber,
    }
  })
}

export function remainingPills(
  blister: BlisterCycle,
  today: string,
  logs: IntakeLog[],
): number {
  const resolution = resolveDate(blister, today)
  if (resolution.type !== 'pill') return 0
  let remaining = 0
  for (let pill = resolution.pillNumber; pill <= blister.config.totalPills; pill += 1) {
    const log = findLog(logs, blister.id, pill)
    if (log?.status !== 'taken') remaining += 1
  }
  return remaining
}

export function remainingActivePills(
  blister: BlisterCycle,
  today: string,
  logs: IntakeLog[],
): number {
  const resolution = resolveDate(blister, today)
  if (resolution.type !== 'pill') return 0
  let remaining = 0
  for (let pill = resolution.pillNumber; pill <= blister.config.totalPills; pill += 1) {
    if (pillKindFor(blister.config, pill) !== 'active') continue
    const log = findLog(logs, blister.id, pill)
    if (log?.status !== 'taken') remaining += 1
  }
  return remaining
}

export function isCycleFinished(blister: BlisterCycle, today: string): boolean {
  return resolveDate(blister, today).type === 'cycle_complete'
}

export function cycleEndDate(blister: BlisterCycle): string {
  const lastSegment = sortedSegments(blister.segments).at(-1)
  if (!lastSegment) return blister.startDate
  const pillsLeft = blister.config.totalPills - lastSegment.startingPill + 1
  return addDays(lastSegment.fromDate, Math.max(0, pillsLeft - 1) + blister.config.pauseDays)
}
