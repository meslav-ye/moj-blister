import { todayLocal } from './dates'
import { normalizeConfig } from './defaults'
import { createId } from './ids'
import { findLog } from './schedule'
import type {
  AppState,
  ArchiveReason,
  BlisterConfig,
  BlisterCycle,
  IntakeLog,
  LogStatus,
} from './types'

export function createBlister(
  config: BlisterConfig,
  startDate: string,
  startingPill: number,
): BlisterCycle {
  const normalized = normalizeConfig(config)
  const pill = Math.min(normalized.totalPills, Math.max(1, Math.round(startingPill)))
  return {
    id: createId('blister'),
    createdAt: new Date().toISOString(),
    startDate,
    startingPill: pill,
    segments: [{ fromDate: startDate, startingPill: pill }],
    config: normalized,
    archivedAt: null,
    archiveReason: null,
  }
}

export function completeOnboarding(
  state: AppState,
  config: BlisterConfig,
  startDate: string,
  startingPill: number,
): AppState {
  const normalized = normalizeConfig(config)
  return {
    ...state,
    onboarded: true,
    config: normalized,
    currentBlister: createBlister(normalized, startDate, startingPill),
  }
}

function upsertLog(
  logs: IntakeLog[],
  blisterId: string,
  pillNumber: number,
  date: string,
  status: LogStatus,
  takenAt: string | null,
): IntakeLog[] {
  const existing = findLog(logs, blisterId, pillNumber)
  const now = new Date().toISOString()
  if (existing) {
    if (existing.status === status && existing.takenAt === takenAt && existing.date === date) {
      return logs
    }
    return logs.map((log) =>
      log.id === existing.id
        ? { ...log, status, takenAt, date, updatedAt: now }
        : log,
    )
  }
  return [
    ...logs,
    {
      id: createId('log'),
      blisterId,
      pillNumber,
      date,
      status,
      takenAt,
      updatedAt: now,
    },
  ]
}

export function markTaken(
  state: AppState,
  blisterId: string,
  pillNumber: number,
  date: string,
  takenAt: string = new Date().toISOString(),
): AppState {
  const existing = findLog(state.logs, blisterId, pillNumber)
  if (existing?.status === 'taken') return state
  return {
    ...state,
    logs: upsertLog(state.logs, blisterId, pillNumber, date, 'taken', takenAt),
  }
}

export function markMissed(
  state: AppState,
  blisterId: string,
  pillNumber: number,
  date: string,
): AppState {
  const existing = findLog(state.logs, blisterId, pillNumber)
  if (existing?.status === 'missed') return state
  return {
    ...state,
    logs: upsertLog(state.logs, blisterId, pillNumber, date, 'missed', null),
  }
}

export function updateTakenTime(
  state: AppState,
  blisterId: string,
  pillNumber: number,
  takenAt: string,
): AppState {
  return {
    ...state,
    logs: state.logs.map((log) =>
      log.blisterId === blisterId && log.pillNumber === pillNumber
        ? { ...log, status: 'taken', takenAt, updatedAt: new Date().toISOString() }
        : log,
    ),
  }
}

export function clearLog(state: AppState, blisterId: string, pillNumber: number): AppState {
  return {
    ...state,
    logs: state.logs.filter(
      (log) => !(log.blisterId === blisterId && log.pillNumber === pillNumber),
    ),
  }
}

export function changeCurrentPosition(
  state: AppState,
  startingPill: number,
  fromDate: string = todayLocal(),
): AppState {
  if (!state.currentBlister) return state
  const pill = Math.min(
    state.currentBlister.config.totalPills,
    Math.max(1, Math.round(startingPill)),
  )
  const segments = [
    ...state.currentBlister.segments.filter((segment) => segment.fromDate !== fromDate),
    { fromDate, startingPill: pill },
  ]
  return {
    ...state,
    currentBlister: {
      ...state.currentBlister,
      segments,
    },
  }
}

export function changeStartDate(state: AppState, startDate: string): AppState {
  if (!state.currentBlister) return state
  const first = state.currentBlister.segments[0]
  const segments = state.currentBlister.segments.map((segment, index) =>
    index === 0 ? { ...segment, fromDate: startDate } : segment,
  )
  return {
    ...state,
    currentBlister: {
      ...state.currentBlister,
      startDate,
      startingPill: first?.startingPill ?? state.currentBlister.startingPill,
      segments,
    },
  }
}

export function archiveAndStartNew(
  state: AppState,
  reason: ArchiveReason,
  startDate: string,
  startingPill: number,
  config: BlisterConfig = state.config,
): AppState {
  const archived = state.currentBlister
    ? [
        ...state.archivedBlisters,
        {
          ...state.currentBlister,
          archivedAt: new Date().toISOString(),
          archiveReason: reason,
        },
      ]
    : state.archivedBlisters

  const normalized = normalizeConfig(config)
  return {
    ...state,
    config: normalized,
    archivedBlisters: archived,
    currentBlister: createBlister(normalized, startDate, startingPill),
  }
}

export function updateDefaultConfig(state: AppState, config: BlisterConfig): AppState {
  return { ...state, config: normalizeConfig(config) }
}

export function updateCurrentLayout(state: AppState, config: BlisterConfig): AppState {
  const normalized = normalizeConfig(config)
  if (!state.currentBlister) {
    return { ...state, config: normalized }
  }
  return {
    ...state,
    config: normalized,
    currentBlister: {
      ...state.currentBlister,
      config: {
        ...state.currentBlister.config,
        brandName: normalized.brandName,
        usualIntakeTime: normalized.usualIntakeTime,
        layout: normalized.layout,
      },
    },
  }
}

export function allBlisters(state: AppState): BlisterCycle[] {
  return [
    ...(state.currentBlister ? [state.currentBlister] : []),
    ...[...state.archivedBlisters].reverse(),
  ]
}
