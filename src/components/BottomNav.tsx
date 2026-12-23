import { CalendarDays, History, Pill, Settings } from 'lucide-react'

export type TabId = 'blister' | 'kalendar' | 'povijest' | 'postavke'

const TABS: Array<{ id: TabId; label: string; icon: typeof Pill }> = [
  { id: 'blister', label: 'Blister', icon: Pill },
  { id: 'kalendar', label: 'Kalendar', icon: CalendarDays },
  { id: 'povijest', label: 'Povijest', icon: History },
  { id: 'postavke', label: 'Postavke', icon: Settings },
]

export function BottomNav({
  tab,
  onChange,
}: {
  tab: TabId
  onChange: (tab: TabId) => void
}) {
  return (
    <nav className="bottom-nav" aria-label="Glavna navigacija">
      {TABS.map((item) => {
        const Icon = item.icon
        const active = tab === item.id
        return (
          <button
            key={item.id}
            type="button"
            className={`nav-btn${active ? ' active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(item.id)}
          >
            <Icon size={20} strokeWidth={active ? 2.4 : 2} />
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}
