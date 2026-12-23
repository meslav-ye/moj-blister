import { isIsoDate, isValidTime } from './dates'
import { normalizeConfig } from './defaults'
import type {
  AppSettings,
  AppState,
  BlisterConfig,
  BlisterCycle,
  IntakeLog,
  LayoutConfig,
  ScheduleSegment,
} from './types'

export const STORAGE_KEY = 'moj-blister:v1'
export const SCHEMA_VERSION = 1 as const

export function defaultSettings(): AppSettings {
  return {
    theme: 'system',
    reminderEnabled: true,
    notificationsEnabled: false,
    discreetNotifications: false,
  }
}

export function emptyState(config: BlisterConfig): AppState {
  return {
    version: SCHEMA_VERSION,
    onboarded: false,
    config,
    currentBlister: null,
    archivedBlisters: [],
    logs: [],
    settings: defaultSettings(),
    lastReminderDate: null,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isLayout(value: unknown): value is LayoutConfig {
  if (!isRecord(value)) return false
  return (
    typeof value.rows === 'number' &&
    typeof value.cols === 'number' &&
    (value.orientation === 'horizontal' || value.orientation === 'vertical') &&
    (value.direction === 'ltr' ||
      value.direction === 'rtl' ||
      value.direction === 'ttb' ||
      value.direction === 'btt') &&
    (value.pathOrder === 'snake' || value.pathOrder === 'straight') &&
    typeof value.showNumbers === 'boolean' &&
    typeof value.showWeekdays === 'boolean' &&
    typeof value.activeColor === 'string' &&
    typeof value.placeboColor === 'string'
  )
}

export function isBlisterConfig(value: unknown): value is BlisterConfig {
  if (!isRecord(value)) return false
  return (
    typeof value.brandName === 'string' &&
    typeof value.totalPills === 'number' &&
    value.totalPills >= 1 &&
    value.totalPills <= 42 &&
    typeof value.activeCount === 'number' &&
    typeof value.placeboCount === 'number' &&
    (value.placeboPlacement === 'end' ||
      value.placeboPlacement === 'start' ||
      value.placeboPlacement === 'custom') &&
    Array.isArray(value.customPlaceboPills) &&
    value.customPlaceboPills.every((n) => typeof n === 'number') &&
    typeof value.pauseDays === 'number' &&
    typeof value.usualIntakeTime === 'string' &&
    isValidTime(value.usualIntakeTime) &&
    isLayout(value.layout)
  )
}

function isSegment(value: unknown): value is ScheduleSegment {
  return (
    isRecord(value) &&
    typeof value.fromDate === 'string' &&
    isIsoDate(value.fromDate) &&
    typeof value.startingPill === 'number'
  )
}

export function isBlisterCycle(value: unknown): value is BlisterCycle {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.startDate === 'string' &&
    isIsoDate(value.startDate) &&
    typeof value.startingPill === 'number' &&
    Array.isArray(value.segments) &&
    value.segments.every(isSegment) &&
    isBlisterConfig(value.config) &&
    (value.archivedAt === null || typeof value.archivedAt === 'string') &&
    (value.archiveReason === null ||
      value.archiveReason === 'completed' ||
      value.archiveReason === 'replaced' ||
      value.archiveReason === 'lost' ||
      value.archiveReason === 'manual')
  )
}

export function isIntakeLog(value: unknown): value is IntakeLog {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.blisterId === 'string' &&
    typeof value.pillNumber === 'number' &&
    typeof value.date === 'string' &&
    isIsoDate(value.date) &&
    (value.status === 'taken' || value.status === 'missed') &&
    (value.takenAt === null || typeof value.takenAt === 'string') &&
    typeof value.updatedAt === 'string'
  )
}

function isSettings(value: unknown): value is AppSettings {
  if (!isRecord(value)) return false
  return (
    (value.theme === 'light' || value.theme === 'dark' || value.theme === 'system') &&
    typeof value.reminderEnabled === 'boolean' &&
    typeof value.notificationsEnabled === 'boolean' &&
    typeof value.discreetNotifications === 'boolean'
  )
}

export function validateAppState(value: unknown): AppState | null {
  if (!isRecord(value)) return null
  if (value.version !== SCHEMA_VERSION) return null
  if (typeof value.onboarded !== 'boolean') return null
  if (!isBlisterConfig(value.config)) return null
  if (value.currentBlister !== null && !isBlisterCycle(value.currentBlister)) return null
  if (!Array.isArray(value.archivedBlisters) || !value.archivedBlisters.every(isBlisterCycle)) {
    return null
  }
  if (!Array.isArray(value.logs) || !value.logs.every(isIntakeLog)) return null
  if (!isSettings(value.settings)) return null
  if (value.lastReminderDate !== null && typeof value.lastReminderDate !== 'string') return null

  return {
    version: SCHEMA_VERSION,
    onboarded: value.onboarded,
    config: normalizeConfig(value.config),
    currentBlister: value.currentBlister
      ? { ...value.currentBlister, config: normalizeConfig(value.currentBlister.config) }
      : null,
    archivedBlisters: value.archivedBlisters.map((cycle) => ({
      ...cycle,
      config: normalizeConfig(cycle.config),
    })),
    logs: value.logs,
    settings: value.settings,
    lastReminderDate: value.lastReminderDate,
  }
}

export function loadState(fallback: AppState): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    return validateAppState(parsed) ?? fallback
  } catch {
    return fallback
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function exportStateJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'Moj blister',
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2,
  )
}

export function importStateJson(raw: string): AppState {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Datoteka nije valjani JSON.')
  }

  const candidate =
    isRecord(parsed) && 'data' in parsed ? parsed.data : parsed
  const state = validateAppState(candidate)
  if (!state) {
    throw new Error('Sigurnosna kopija nije valjana ili je oštećena.')
  }
  return state
}
