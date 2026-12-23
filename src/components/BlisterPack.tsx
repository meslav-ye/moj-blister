import { useMemo } from 'react'
import { STATUS_LABEL } from '../lib/copy'
import { weekdayShort } from '../lib/dates'
import { pillPositions } from '../lib/layout'
import type { BlisterCycle, PillView } from '../lib/types'

export function BlisterPack({
  blister,
  pills,
  poppedPill,
  onSelect,
}: {
  blister: BlisterCycle
  pills: PillView[]
  poppedPill: number | null
  onSelect: (pill: PillView) => void
}) {
  const { layout, totalPills } = blister.config
  const positions = useMemo(
    () => pillPositions(layout, totalPills),
    [layout, totalPills],
  )

  const byCell = useMemo(() => {
    const map = new Map<string, PillView>()
    for (const pill of pills) {
      const cell = positions.get(pill.pillNumber)
      if (cell) map.set(`${cell.row}:${cell.col}`, pill)
    }
    return map
  }, [pills, positions])

  const weekdayLabels = useMemo(() => {
    if (!layout.showWeekdays) return []
    if (layout.orientation === 'vertical') {
      return Array.from({ length: layout.rows }, (_, row) => {
        const pill = pills.find((item) => positions.get(item.pillNumber)?.row === row)
        return pill ? weekdayShort(pill.date) : ''
      })
    }
    return Array.from({ length: layout.cols }, (_, col) => {
      const pill = pills.find((item) => positions.get(item.pillNumber)?.col === col)
      return pill ? weekdayShort(pill.date) : ''
    })
  }, [layout.cols, layout.orientation, layout.rows, layout.showWeekdays, pills, positions])

  return (
    <div className="blister-card">
      <div
        className="flex gap-2"
        style={{
          flexDirection: layout.orientation === 'vertical' ? 'row' : 'column',
        }}
      >
        {layout.showWeekdays && layout.orientation === 'vertical' && (
          <div className="weekday-col" aria-hidden="true">
            {weekdayLabels.map((label, index) => (
              <span key={`${label}-${index}`}>{label}</span>
            ))}
          </div>
        )}
        {layout.showWeekdays && layout.orientation === 'horizontal' && (
          <div
            className="grid mb-1"
            style={{ gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))` }}
          >
            {weekdayLabels.map((label, index) => (
              <span key={`${label}-${index}`} className="text-center text-[10px] font-bold uppercase muted">
                {label}
              </span>
            ))}
          </div>
        )}
        <div className="relative flex-1">
          <div
            className="blister-grid"
            style={{
              gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${layout.rows}, minmax(44px, auto))`,
              justifyItems: 'center',
            }}
          >
            {Array.from({ length: layout.rows * layout.cols }, (_, index) => {
              const row = Math.floor(index / layout.cols)
              const col = index % layout.cols
              const pill = byCell.get(`${row}:${col}`)
              if (!pill) return <div key={`empty-${row}-${col}`} />
              const color =
                pill.pillKind === 'placebo' ? layout.placeboColor : layout.activeColor
              return (
                <button
                  key={pill.pillNumber}
                  type="button"
                  className={[
                    'pill-btn',
                    pill.visualStatus,
                    pill.isToday ? 'today' : '',
                    poppedPill === pill.pillNumber ? 'just-popped' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ ['--pill-color' as string]: color }}
                  aria-label={`Tableta ${pill.pillNumber}, ${pill.pillKind === 'placebo' ? 'placebo' : 'aktivna'}, ${STATUS_LABEL[pill.visualStatus]}`}
                  onClick={() => onSelect(pill)}
                >
                  <span className="pill-well">
                    <span className="pill-face">
                      {layout.showNumbers ? pill.pillNumber : ''}
                    </span>
                  </span>
                  {pill.pillKind === 'placebo' && (
                    <span className="pill-mark placebo" aria-hidden="true">
                      P
                    </span>
                  )}
                  {pill.visualStatus === 'taken' && (
                    <span className="pill-mark taken" aria-hidden="true">
                      ✓
                    </span>
                  )}
                  {pill.visualStatus === 'missed' && (
                    <span className="pill-mark missed" aria-hidden="true">
                      ×
                    </span>
                  )}
                  {pill.visualStatus === 'unrecorded' && (
                    <span className="pill-mark unrecorded" aria-hidden="true">
                      ?
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
