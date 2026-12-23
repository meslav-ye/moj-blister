import { useState } from 'react'
import { STATUS_LABEL } from '../lib/copy'
import { combineDateAndTime, formatCroatianDate, formatLocalTime } from '../lib/dates'
import type { PillView } from '../lib/types'

export function PillSheet({
  pill,
  onClose,
  onTaken,
  onMissed,
  onUndo,
  onEditTime,
  today,
}: {
  pill: PillView
  onClose: () => void
  onTaken: () => void
  onMissed: () => void
  onUndo: () => void
  onEditTime: (takenAt: string) => void
  today: string
}) {
  const [editing, setEditing] = useState(false)
  const [time, setTime] = useState(
    pill.log?.takenAt ? formatLocalTime(pill.log.takenAt) : '21:00',
  )
  const isFuture = pill.date > today && pill.visualStatus !== 'before_tracking'

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pill-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h2 id="pill-sheet-title" className="text-lg font-semibold">
              Tableta {pill.pillNumber}
            </h2>
            <p className="muted text-sm">{formatCroatianDate(pill.date)}</p>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Zatvori
          </button>
        </div>
        <div className="panel mb-3">
          <p>
            Vrsta: <strong>{pill.pillKind === 'placebo' ? 'placebo' : 'aktivna'}</strong>
          </p>
          <p>
            Status: <strong>{STATUS_LABEL[pill.visualStatus]}</strong>
          </p>
          {pill.log?.takenAt && (
            <p>
              Vrijeme: <strong>{formatLocalTime(pill.log.takenAt)}</strong>
            </p>
          )}
        </div>
        {isFuture && !pill.log ? (
          <p className="muted">Ova tableta još nije na redu. Evidencija je moguća na njezin dan ili kasnije.</p>
        ) : isFuture && pill.log ? (
          <div className="grid gap-2">
            <p className="muted">Ova evidencija je unesena prije dana tablete. Možete je poništiti.</p>
            <button type="button" className="ghost-btn" onClick={onUndo}>
              Poništi evidenciju
            </button>
          </div>
        ) : editing ? (
          <div className="grid gap-2">
            <label className="field">
              <span className="label">Vrijeme uzimanja</span>
              <input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
            </label>
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                onEditTime(combineDateAndTime(pill.date, time))
                setEditing(false)
              }}
            >
              Spremi vrijeme
            </button>
          </div>
        ) : (
          <div className="grid gap-2">
            <button
              type="button"
              className="primary-btn"
              disabled={pill.visualStatus === 'taken'}
              onClick={onTaken}
            >
              Označi kao popijenu
            </button>
            <button
              type="button"
              className="ghost-btn"
              disabled={pill.visualStatus === 'missed'}
              onClick={onMissed}
            >
              Označi kao propuštenu
            </button>
            <button
              type="button"
              className="ghost-btn"
              disabled={!pill.log}
              onClick={() => setEditing(true)}
            >
              Uredi vrijeme uzimanja
            </button>
            <button
              type="button"
              className="ghost-btn"
              disabled={!pill.log}
              onClick={onUndo}
            >
              Poništi evidenciju
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
