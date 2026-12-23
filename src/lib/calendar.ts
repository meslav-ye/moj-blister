import { compareIsoDates } from './dates'
import { allBlisters } from './actions'
import { findLog, resolveDate } from './schedule'
import type { AppState, BlisterCycle, DayResolution, IntakeLog, PillKind } from './types'

export interface CalendarDayInfo {
  date: string
  blister: BlisterCycle | null
  resolution: DayResolution
  log: IntakeLog | null
  pillKind: PillKind | null
  isNewBlisterStart: boolean
}

function blisterForDate(state: AppState, date: string): BlisterCycle | null {
  const cycles = allBlisters(state)
  const matches = cycles.filter((cycle) => {
    if (compareIsoDates(date, cycle.startDate) < 0) return false
    const resolution = resolveDate(cycle, date)
    return resolution.type === 'pill' || resolution.type === 'pause' || resolution.type === 'cycle_complete'
  })
  if (matches.length === 0) {
    return (
      cycles.find((cycle) => compareIsoDates(date, cycle.startDate) >= 0) ?? null
    )
  }
  const current = matches.find((cycle) => cycle.id === state.currentBlister?.id)
  if (current && resolveDate(current, date).type !== 'cycle_complete') return current
  return matches.sort((a, b) => compareIsoDates(b.startDate, a.startDate))[0] ?? null
}

export function calendarDayInfo(state: AppState, date: string): CalendarDayInfo {
  const blister = blisterForDate(state, date)
  if (!blister) {
    return {
      date,
      blister: null,
      resolution: { type: 'no_blister' },
      log: null,
      pillKind: null,
      isNewBlisterStart: false,
    }
  }

  const resolution = resolveDate(blister, date)
  const log =
    resolution.type === 'pill' ? findLog(state.logs, blister.id, resolution.pillNumber) : null

  return {
    date,
    blister,
    resolution,
    log,
    pillKind: resolution.type === 'pill' ? resolution.pillKind : null,
    isNewBlisterStart: date === blister.startDate,
  }
}
