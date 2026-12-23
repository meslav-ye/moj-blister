import { useMemo, useState } from 'react'
import { BlisterPack } from '../components/BlisterPack'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PillSheet } from '../components/PillSheet'
import { DISCLAIMER } from '../lib/copy'
import { formatCroatianDate, formatLocalTime } from '../lib/dates'
import {
  buildPillViews,
  findLog,
  remainingPills,
  resolveDate,
} from '../lib/schedule'
import { useAppState } from '../state/AppStateContext'
import type { PillView } from '../lib/types'

export function BlisterScreen() {
  const {
    state,
    today,
    logTaken,
    logMissed,
    undoLog,
    editTakenTime,
    startNewBlister,
  } = useAppState()
  const blister = state.currentBlister
  const [selected, setSelected] = useState<PillView | null>(null)
  const [poppedPill, setPoppedPill] = useState<number | null>(null)
  const [askNew, setAskNew] = useState(false)

  const pills = useMemo(
    () => (blister ? buildPillViews(blister, today, state.logs) : []),
    [blister, today, state.logs],
  )

  if (!blister) {
    return <p>Nema aktivnog blistera.</p>
  }

  const resolution = resolveDate(blister, today)
  const todayLog =
    resolution.type === 'pill' ? findLog(state.logs, blister.id, resolution.pillNumber) : null
  const remaining = remainingPills(blister, today, state.logs)
  const todayTaken = todayLog?.status === 'taken'

  let headline = 'Danas nema tablete na rasporedu.'
  if (resolution.type === 'pill' && !todayLog) {
    headline = `Danas je na redu tableta ${resolution.pillNumber}.`
  } else if (resolution.type === 'pill' && todayLog?.status === 'taken' && todayLog.takenAt) {
    headline = `Današnja tableta evidentirana je u ${formatLocalTime(todayLog.takenAt)}.`
  } else if (resolution.type === 'pill' && todayLog?.status === 'missed') {
    headline = 'Današnja tableta označena je kao propuštena.'
  } else if (resolution.type === 'pause') {
    headline = `Danas je dan pauze (${resolution.pauseIndex}. od ${resolution.pauseTotal}).`
  } else if (resolution.type === 'cycle_complete') {
    headline = 'Raspored ovog blistera je završen.'
  }

  const markToday = () => {
    if (resolution.type !== 'pill' || todayTaken) return
    logTaken(blister.id, resolution.pillNumber, today)
    setPoppedPill(resolution.pillNumber)
    window.setTimeout(() => setPoppedPill(null), 420)
  }

  return (
    <div className="grid gap-3">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="muted text-sm">{formatCroatianDate(today)}</p>
          <h1 className="text-xl font-semibold">Moj blister</h1>
        </div>
        {blister.config.brandName && (
          <p className="muted text-sm">{blister.config.brandName}</p>
        )}
      </header>

      <section className="panel">
        <p className="text-base font-medium">{headline}</p>
        <p className="muted text-sm mt-1">
          Preostalo tableta prema rasporedu: {remaining}
        </p>
        <p className="muted text-sm">Uobičajeno vrijeme: {blister.config.usualIntakeTime}</p>
      </section>

      {resolution.type === 'pill' && (
        <button
          type="button"
          className="primary-btn"
          disabled={todayTaken}
          onClick={markToday}
        >
          {todayTaken ? 'Današnja tableta je evidentirana' : 'Označi kao popijenu'}
        </button>
      )}

      {resolution.type === 'cycle_complete' && (
        <button type="button" className="primary-btn" onClick={() => setAskNew(true)}>
          Započni novi blister
        </button>
      )}

      <BlisterPack
        blister={blister}
        pills={pills}
        poppedPill={poppedPill}
        onSelect={setSelected}
      />

      <div className="legend">
        <span>obrubljeno: danas</span>
        <span>✓ popijena</span>
        <span>× propuštena</span>
        <span>? neevidentirano</span>
        <span>P placebo</span>
        <span>sivo: prije početka</span>
      </div>

      <p className="muted text-xs leading-5">{DISCLAIMER}</p>

      {selected && (
        <PillSheet
          pill={pills.find((pill) => pill.pillNumber === selected.pillNumber) ?? selected}
          onClose={() => setSelected(null)}
          onTaken={() => {
            if (selected.date > today && selected.visualStatus !== 'before_tracking') return
            logTaken(blister.id, selected.pillNumber, selected.date)
            setPoppedPill(selected.pillNumber)
            window.setTimeout(() => setPoppedPill(null), 420)
          }}
          onMissed={() => {
            if (selected.date > today && selected.visualStatus !== 'before_tracking') return
            logMissed(blister.id, selected.pillNumber, selected.date)
          }}
          onUndo={() => undoLog(blister.id, selected.pillNumber)}
          onEditTime={(takenAt) => editTakenTime(blister.id, selected.pillNumber, takenAt)}
          today={today}
        />
      )}

      {askNew && (
        <ConfirmDialog
          title="Novi blister"
          body="Trenutačni blister spremit će se u povijest. Novi blister kreće od tablete 1 s današnjim datumom, prema vašim postavkama."
          confirmLabel="Započni novi blister"
          onCancel={() => setAskNew(false)}
          onConfirm={() => {
            startNewBlister('completed', today, 1)
            setAskNew(false)
          }}
        />
      )}
    </div>
  )
}
