import { useState } from 'react'
import { BottomNav, type TabId } from './components/BottomNav'
import { reminderText } from './lib/reminders'
import { BlisterScreen } from './screens/BlisterScreen'
import { CalendarScreen } from './screens/CalendarScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { Onboarding } from './screens/Onboarding'
import { SettingsScreen } from './screens/SettingsScreen'
import { useAppState } from './state/AppStateContext'

export default function App() {
  const { state, reminderVisible, dismissReminder } = useAppState()
  const [tab, setTab] = useState<TabId>('blister')

  if (!state.onboarded) return <Onboarding />

  return (
    <>
      <div className="app-shell">
        {reminderVisible && (
          <div className="reminder-banner" role="status">
            <span>{reminderText(state.settings.discreetNotifications)}</span>
            <button type="button" className="ghost-btn" onClick={dismissReminder}>
              U redu
            </button>
          </div>
        )}
        {tab === 'blister' && <BlisterScreen />}
        {tab === 'kalendar' && <CalendarScreen />}
        {tab === 'povijest' && <HistoryScreen />}
        {tab === 'postavke' && <SettingsScreen />}
      </div>
      <BottomNav tab={tab} onChange={setTab} />
    </>
  )
}
