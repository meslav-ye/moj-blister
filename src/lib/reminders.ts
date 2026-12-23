import { currentTimeHHmm } from './dates'
import type { AppState } from './types'
import { resolveDate } from './schedule'
import { findLog } from './schedule'

export function reminderText(discreet: boolean): string {
  return discreet ? 'Vrijeme za dnevni podsjetnik' : 'Vrijeme je za današnju tabletu.'
}

export function shouldShowInAppReminder(
  state: AppState,
  today: string,
  now: Date = new Date(),
): boolean {
  if (!state.onboarded || !state.settings.reminderEnabled || !state.currentBlister) return false
  if (state.lastReminderDate === today) return false
  const resolution = resolveDate(state.currentBlister, today)
  if (resolution.type !== 'pill') return false
  const log = findLog(state.logs, state.currentBlister.id, resolution.pillNumber)
  if (log) return false
  return currentTimeHHmm(now) >= state.currentBlister.config.usualIntakeTime
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.requestPermission()
}

export function showBrowserNotification(discreet: boolean): void {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  try {
    new Notification('Moj blister', {
      body: reminderText(discreet),
      silent: false,
    })
  } catch {
    // Some browsers expose Notification but reject construction.
  }
}
