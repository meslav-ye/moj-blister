import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PillSheet } from '../components/PillSheet'
import { calendarDayInfo } from '../lib/calendar'
import { STATUS_LABEL } from '../lib/copy'
import {
  formatCroatianDate,
  formatLocalTime,
  formatMonthTitle,
  monthMatrix,
  parseLocalDate,
  shiftMonth,
  WEEKDAYS_SHORT,
} from '../lib/dates'
import { visualStatusForPill } from '../lib/schedule'
import { useAppState } from '../state/AppStateContext'
import type { PillView } from '../lib/types'

export function CalendarScreen() {
  const { state, today, logTaken, logMissed, undoLog, editTakenTime } = useAppState()
  const initial = parseLocalDate(today)
  const [year, setYear] = useState(initial.getFullYear())
  const [monthIndex, setMonthIndex] = useState(initial.getMonth())
  const [selectedDate, setSelectedDate] = useState<string | null>(today)
  const [sheetPill, setSheetPill] = useState<PillView | null>(null)

  const cells = useMemo(() => monthMatrix(year, monthIndex), [year, monthIndex])
  const selected = selectedDate ? calendarDayInfo(state, selectedDate) : null
  const liveSheet =
    sheetPill && selected?.blister && selected.resolution.type === 'pill'
      ? {
          ...sheetPill,
          log: selected.log,
          visualStatus: visualStatusForPill(
            selected.blister,
            selected.resolution.pillNumber,
            today,
            state.logs,
          ),
        }
      : sheetPill

  const openPillFromDate = (date: string) => {
    const info = calendarDayInfo(state, date)
    setSelectedDate(date)
    if (info.blister && info.resolution.type === 'pill') {
      const visualStatus = visualStatusForPill(
        info.blister,
        info.resolution.pillNumber,
        today,
        state.logs,
      )
      setSheetPill({
        pillNumber: info.resolution.pillNumber,
        pillKind: info.resolution.pillKind,
        date,
        visualStatus,
        log: info.log,
        isToday: date === today,
      })
    } else {
      setSheetPill(null)
    }
  }

  return (
    <div className="grid gap-4">
      <header className="flex items-center justify-between">
        <button
          type="button"
          className="ghost-btn"
          aria-label="Prethodni mjesec"
          onClick={() => {
            const next = shiftMonth(year, monthIndex, -1)
            setYear(next.year)
            setMonthIndex(next.monthIndex)
          }}
        >
          <ChevronLeft size={18} />
        </button>
        <h1 className="text-xl font-semibold capitalize">{formatMonthTitle(year, monthIndex)}</h1>
        <button
          type="button"
          className="ghost-btn"
          aria-label="Sljedeći mjesec"
          onClick={() => {
            const next = shiftMonth(year, monthIndex, 1)
            setYear(next.year)
            setMonthIndex(next.monthIndex)
          }}
        >
          <ChevronRight size={18} />
        </button>
      </header>

      <section className="panel">
        <div className="cal-grid mb-2">
          {WEEKDAYS_SHORT.map((day) => (
            <div key={day} className="text-center text-xs font-semibold muted uppercase">
              {day}
            </div>
          ))}
        </div>
        <div className="cal-grid">
          {cells.map((date, index) => {
            if (!date) return <div key={`empty-${index}`} />
            const info = calendarDayInfo(state, date)
            const classes = ['cal-day']
            if (date === today) classes.push('today')
            if (info.log?.status === 'taken') classes.push('taken')
            if (info.log?.status === 'missed') classes.push('missed')
            if (
              info.resolution.type === 'pill' &&
              !info.log &&
              date < today &&
              info.blister
            ) {
              const status = visualStatusForPill(
                info.blister,
                info.resolution.pillNumber,
                today,
                state.logs,
              )
              if (status === 'unrecorded') classes.push('unrecorded')
            }
            if (info.resolution.type === 'pause') classes.push('pause')
            if (info.pillKind === 'placebo') classes.push('placebo')
            if (info.isNewBlisterStart) classes.push('start')
            return (
              <button
                key={date}
                type="button"
                className={classes.join(' ')}
                onClick={() => openPillFromDate(date)}
              >
                {parseLocalDate(date).getDate()}
              </button>
            )
          })}
        </div>
      </section>

      <div className="legend">
        <span><i style={{ background: '#7d9a78' }} />popijena</span>
        <span><i style={{ background: '#c45c55' }} />propuštena</span>
        <span><i style={{ background: '#d0893a' }} />neevidentirano</span>
        <span><i style={{ background: '#d9a3a0' }} />pauza / placebo</span>
        <span><i style={{ background: 'var(--sage-deep)' }} />početak blistera</span>
      </div>

      {selected && (
        <section className="panel">
          <h2 className="font-semibold">{formatCroatianDate(selected.date)}</h2>
          {selected.resolution.type === 'pill' && (
            <>
              <p className="mt-2">Tableta {selected.resolution.pillNumber}</p>
              <p className="muted text-sm">
                {selected.resolution.pillKind === 'placebo' ? 'Placebo' : 'Aktivna'} ·{' '}
                {selected.log
                  ? STATUS_LABEL[selected.log.status]
                  : selected.date < today
                    ? STATUS_LABEL.unrecorded
                    : selected.date === today
                      ? STATUS_LABEL.today
                      : STATUS_LABEL.future}
              </p>
              {selected.log?.takenAt && (
                <p className="muted text-sm">Vrijeme: {formatLocalTime(selected.log.takenAt)}</p>
              )}
              <button
                type="button"
                className="primary-btn mt-3"
                onClick={() => openPillFromDate(selected.date)}
              >
                Uredi evidenciju
              </button>
            </>
          )}
          {selected.resolution.type === 'pause' && (
            <p className="mt-2">
              Dan pauze {selected.resolution.pauseIndex} od {selected.resolution.pauseTotal}.
            </p>
          )}
          {selected.resolution.type === 'cycle_complete' && (
            <p className="mt-2">Raspored blistera za ovaj dan je već završen.</p>
          )}
          {(selected.resolution.type === 'before_tracking' ||
            selected.resolution.type === 'no_blister') && (
            <p className="mt-2 muted">Za ovaj dan nema evidentiranog rasporeda.</p>
          )}
        </section>
      )}

      {liveSheet && selected?.blister && (
        <PillSheet
          pill={liveSheet}
          onClose={() => setSheetPill(null)}
          onTaken={() =>
            logTaken(selected.blister!.id, liveSheet.pillNumber, liveSheet.date)
          }
          onMissed={() =>
            logMissed(selected.blister!.id, liveSheet.pillNumber, liveSheet.date)
          }
          onUndo={() => undoLog(selected.blister!.id, liveSheet.pillNumber)}
          onEditTime={(takenAt) =>
            editTakenTime(selected.blister!.id, liveSheet.pillNumber, takenAt)
          }
          today={today}
        />
      )}
    </div>
  )
}
