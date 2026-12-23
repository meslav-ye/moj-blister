export type PillKind = 'active' | 'placebo'
export type LogStatus = 'taken' | 'missed'
export type ThemePreference = 'light' | 'dark' | 'system'
export type Orientation = 'horizontal' | 'vertical'
export type Direction = 'ltr' | 'rtl' | 'ttb' | 'btt'
export type PathOrder = 'snake' | 'straight'
export type PlaceboPlacement = 'end' | 'start' | 'custom'
export type ArchiveReason = 'completed' | 'replaced' | 'lost' | 'manual'

export type PillVisualStatus =
  | 'future'
  | 'today'
  | 'taken'
  | 'missed'
  | 'unrecorded'
  | 'before_tracking'

export interface LayoutConfig {
  rows: number
  cols: number
  orientation: Orientation
  direction: Direction
  pathOrder: PathOrder
  showNumbers: boolean
  showWeekdays: boolean
  activeColor: string
  placeboColor: string
}

export interface BlisterConfig {
  brandName: string
  totalPills: number
  activeCount: number
  placeboCount: number
  placeboPlacement: PlaceboPlacement
  customPlaceboPills: number[]
  pauseDays: number
  usualIntakeTime: string
  layout: LayoutConfig
}

export interface ScheduleSegment {
  fromDate: string
  startingPill: number
}

export interface BlisterCycle {
  id: string
  createdAt: string
  startDate: string
  startingPill: number
  segments: ScheduleSegment[]
  config: BlisterConfig
  archivedAt: string | null
  archiveReason: ArchiveReason | null
}

export interface IntakeLog {
  id: string
  blisterId: string
  pillNumber: number
  date: string
  status: LogStatus
  takenAt: string | null
  updatedAt: string
}

export interface AppSettings {
  theme: ThemePreference
  reminderEnabled: boolean
  notificationsEnabled: boolean
  discreetNotifications: boolean
}

export interface AppState {
  version: 1
  onboarded: boolean
  config: BlisterConfig
  currentBlister: BlisterCycle | null
  archivedBlisters: BlisterCycle[]
  logs: IntakeLog[]
  settings: AppSettings
  lastReminderDate: string | null
}

export type DayResolution =
  | { type: 'before_tracking' }
  | { type: 'pill'; pillNumber: number; pillKind: PillKind }
  | { type: 'pause'; pauseIndex: number; pauseTotal: number }
  | { type: 'cycle_complete' }
  | { type: 'no_blister' }

export interface PillView {
  pillNumber: number
  pillKind: PillKind
  date: string
  visualStatus: PillVisualStatus
  log: IntakeLog | null
  isToday: boolean
}
