import { useMemo, useState } from 'react'
import { PillSheet } from '../components/PillSheet'
import { allBlisters } from '../lib/actions'
import { ARCHIVE_REASON_LABEL, STATUS_LABEL } from '../lib/copy'
import { formatCroatianDateShort, formatLocalTime } from '../lib/dates'
import { pillKindFor } from '../lib/defaults'
import { dateForPill, findLog, visualStatusForPill } from '../lib/schedule'
import { useAppState } from '../state/AppStateContext'
import type { PillView } from '../lib/types'

export function HistoryScreen() {
  const { state, today, logTaken, logMissed, undoLog, editTakenTime } = useAppState()
  const blisters = allBlisters(state)
  const [openId, setOpenId] = useState(state.currentBlister?.id ?? blisters[0]?.id ?? '')
  const [sheetPill, setSheetPill] = useState<PillView | null>(null)

  const selected = blisters.find((blister) => blister.id === openId) ?? blisters[0]

  const entries = useMemo(() => {
    if (!selected) return []
    return Array.from({ length: selected.config.totalPills }, (_, index) => {
      const pillNumber = index + 1
      const log = findLog(state.logs, selected.id, pillNumber)
      return {
        pillNumber,
        date: log?.date ?? dateForPill(selected, pillNumber),
        log,
        status: visualStatusForPill(selected, pillNumber, today, state.logs),
        pillKind: pillKindFor(selected.config, pillNumber),
      }
    })
      .filter((entry) => entry.log || entry.date <= today || entry.status === 'before_tracking')
      .sort((a, b) => (a.date < b.date ? 1 : -1))
  }, [selected, state.logs, today])

  const liveSheet = useMemo(() => {
    if (!sheetPill || !selected) return null
    const log = findLog(state.logs, selected.id, sheetPill.pillNumber)
    return {
      ...sheetPill,
      log,
      visualStatus: visualStatusForPill(selected, sheetPill.pillNumber, today, state.logs),
    }
  }, [selected, sheetPill, state.logs, today])

  if (!selected) {
    return <p className="muted">Još nema spremljene povijesti.</p>
  }

  return (
    <div className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Povijest</h1>
        <p className="muted text-sm mt-1">Trenutačni i prethodni blisteri te pojedinačne evidencije.</p>
      </header>

      <div className="grid gap-2">
        {blisters.map((blister, index) => (
          <button
            key={blister.id}
            type="button"
            className={`history-item${blister.id === selected.id ? ' outline outline-2 outline-[var(--sage)]' : ''}`}
            onClick={() => setOpenId(blister.id)}
          >
            <strong>
              {blister.archivedAt ? `Blister ${blisters.length - index}` : 'Trenutačni blister'}
            </strong>
            <div className="muted text-sm">
              Početak {formatCroatianDateShort(blister.startDate)} · tableta {blister.startingPill}
              {blister.config.brandName ? ` · ${blister.config.brandName}` : ''}
            </div>
            {blister.archiveReason && (
              <div className="muted text-xs mt-1">
                {ARCHIVE_REASON_LABEL[blister.archiveReason]}
              </div>
            )}
          </button>
        ))}
      </div>

      <section className="grid gap-2">
        {entries.map((entry) => (
          <button
            key={`${selected.id}-${entry.pillNumber}`}
            type="button"
            className="history-item"
            onClick={() =>
              setSheetPill({
                pillNumber: entry.pillNumber,
                pillKind: entry.pillKind,
                date: entry.date,
                visualStatus: entry.status,
                log: entry.log,
                isToday: entry.date === today,
              })
            }
          >
            <div className="flex justify-between gap-3">
              <strong>
                Tableta {entry.pillNumber}
                {entry.pillKind === 'placebo' ? ' · P' : ''}
              </strong>
              <span className="muted text-sm">{formatCroatianDateShort(entry.date)}</span>
            </div>
            <div className="muted text-sm mt-1">
              {STATUS_LABEL[entry.status]}
              {entry.log?.takenAt ? ` · ${formatLocalTime(entry.log.takenAt)}` : ''}
            </div>
          </button>
        ))}
      </section>

      {liveSheet && (
        <PillSheet
          pill={liveSheet}
          onClose={() => setSheetPill(null)}
          onTaken={() => logTaken(selected.id, liveSheet.pillNumber, liveSheet.date)}
          onMissed={() => logMissed(selected.id, liveSheet.pillNumber, liveSheet.date)}
          onUndo={() => undoLog(selected.id, liveSheet.pillNumber)}
          onEditTime={(takenAt) => editTakenTime(selected.id, liveSheet.pillNumber, takenAt)}
          today={today}
        />
      )}
    </div>
  )
}
