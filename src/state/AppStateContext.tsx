import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  archiveAndStartNew,
  changeCurrentPosition,
  changeStartDate,
  clearLog,
  completeOnboarding,
  markMissed,
  markTaken,
  updateCurrentLayout,
  updateDefaultConfig,
  updateTakenTime,
} from '../lib/actions'
import { todayLocal } from '../lib/dates'
import { presetConfig } from '../lib/defaults'
import {
  shouldShowInAppReminder,
  showBrowserNotification,
} from '../lib/reminders'
import {
  clearState,
  emptyState,
  loadState,
  saveState,
} from '../lib/storage'
import type {
  AppSettings,
  AppState,
  ArchiveReason,
  BlisterConfig,
  ThemePreference,
} from '../lib/types'

interface AppStateContextValue {
  state: AppState
  today: string
  reminderVisible: boolean
  dismissReminder: () => void
  finishOnboarding: (config: BlisterConfig, startDate: string, startingPill: number) => void
  logTaken: (blisterId: string, pillNumber: number, date: string, takenAt?: string) => boolean
  logMissed: (blisterId: string, pillNumber: number, date: string) => void
  editTakenTime: (blisterId: string, pillNumber: number, takenAt: string) => void
  undoLog: (blisterId: string, pillNumber: number) => void
  setPosition: (startingPill: number, fromDate?: string) => void
  setStartDate: (startDate: string) => void
  startNewBlister: (
    reason: ArchiveReason,
    startDate: string,
    startingPill: number,
    config?: BlisterConfig,
  ) => void
  saveConfig: (config: BlisterConfig) => void
  saveSettings: (settings: Partial<AppSettings>) => void
  replaceState: (next: AppState) => void
  resetAll: () => void
}

const AppStateContext = createContext<AppStateContextValue | null>(null)

function applyTheme(theme: ThemePreference): void {
  const root = document.documentElement
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const dark = theme === 'dark' || (theme === 'system' && systemDark)
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() =>
    loadState(emptyState(presetConfig(28))),
  )
  const [today, setToday] = useState(() => todayLocal())
  const [reminderVisible, setReminderVisible] = useState(false)
  const loggingLock = useRef(false)

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    applyTheme(state.settings.theme)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme(state.settings.theme)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [state.settings.theme])

  useEffect(() => {
    const tick = () => {
      const nextToday = todayLocal()
      setToday((current) => (current === nextToday ? current : nextToday))
      setState((current) => {
        if (!shouldShowInAppReminder(current, nextToday)) return current
        setReminderVisible(true)
        if (
          current.settings.notificationsEnabled &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          showBrowserNotification(current.settings.discreetNotifications)
        }
        return { ...current, lastReminderDate: nextToday }
      })
    }
    tick()
    const id = window.setInterval(tick, 20_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const finishOnboarding = useCallback(
    (config: BlisterConfig, startDate: string, startingPill: number) => {
      setState((current) => completeOnboarding(current, config, startDate, startingPill))
    },
    [],
  )

  const logTaken = useCallback(
    (blisterId: string, pillNumber: number, date: string, takenAt?: string) => {
      if (loggingLock.current) return false
      loggingLock.current = true
      let changed = false
      setState((current) => {
        const next = markTaken(current, blisterId, pillNumber, date, takenAt)
        changed = next !== current
        return next
      })
      window.setTimeout(() => {
        loggingLock.current = false
      }, 450)
      return changed
    },
    [],
  )

  const logMissed = useCallback((blisterId: string, pillNumber: number, date: string) => {
    setState((current) => markMissed(current, blisterId, pillNumber, date))
  }, [])

  const editTakenTime = useCallback((blisterId: string, pillNumber: number, takenAt: string) => {
    setState((current) => updateTakenTime(current, blisterId, pillNumber, takenAt))
  }, [])

  const undoLog = useCallback((blisterId: string, pillNumber: number) => {
    setState((current) => clearLog(current, blisterId, pillNumber))
  }, [])

  const setPosition = useCallback((startingPill: number, fromDate?: string) => {
    setState((current) => changeCurrentPosition(current, startingPill, fromDate))
  }, [])

  const setStartDate = useCallback((startDate: string) => {
    setState((current) => changeStartDate(current, startDate))
  }, [])

  const startNewBlister = useCallback(
    (
      reason: ArchiveReason,
      startDate: string,
      startingPill: number,
      config?: BlisterConfig,
    ) => {
      setState((current) => archiveAndStartNew(current, reason, startDate, startingPill, config))
    },
    [],
  )

  const saveConfig = useCallback((config: BlisterConfig) => {
    setState((current) => updateCurrentLayout(updateDefaultConfig(current, config), config))
  }, [])

  const saveSettings = useCallback((settings: Partial<AppSettings>) => {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, ...settings },
    }))
  }, [])

  const replaceState = useCallback((next: AppState) => {
    setState(next)
  }, [])

  const resetAll = useCallback(() => {
    clearState()
    setState(emptyState(presetConfig(28)))
    setReminderVisible(false)
  }, [])

  const dismissReminder = useCallback(() => setReminderVisible(false), [])

  const value = useMemo(
    () => ({
      state,
      today,
      reminderVisible,
      dismissReminder,
      finishOnboarding,
      logTaken,
      logMissed,
      editTakenTime,
      undoLog,
      setPosition,
      setStartDate,
      startNewBlister,
      saveConfig,
      saveSettings,
      replaceState,
      resetAll,
    }),
    [
      state,
      today,
      reminderVisible,
      dismissReminder,
      finishOnboarding,
      logTaken,
      logMissed,
      editTakenTime,
      undoLog,
      setPosition,
      setStartDate,
      startNewBlister,
      saveConfig,
      saveSettings,
      replaceState,
      resetAll,
    ],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppStateContextValue {
  const value = useContext(AppStateContext)
  if (!value) throw new Error('useAppState mora biti unutar AppStateProvider')
  return value
}
