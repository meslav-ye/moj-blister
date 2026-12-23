import { describe, expect, it } from 'vitest'
import {
  archiveAndStartNew,
  changeCurrentPosition,
  clearLog,
  completeOnboarding,
  markMissed,
  markTaken,
} from './actions'
import { addDays, diffDays, monthMatrix, shiftMonth } from './dates'
import { pillKindFor, presetConfig } from './defaults'
import { pillPositions, takeOrderCells } from './layout'
import { shouldShowInAppReminder } from './reminders'
import {
  buildPillViews,
  remainingPills,
  resolveDate,
  visualStatusForPill,
} from './schedule'
import {
  emptyState,
  exportStateJson,
  importStateJson,
  STORAGE_KEY,
  loadState,
  saveState,
} from './storage'
import type { AppState } from './types'

function onboard(startDate: string, startingPill: number, size: 21 | 24 | 28 = 28): AppState {
  return completeOnboarding(emptyState(presetConfig(size)), presetConfig(size), startDate, startingPill)
}

describe('praćenje od proizvoljne tablete', () => {
  it('kreće od tablete 1', () => {
    const state = onboard('2026-12-01', 1)
    const day = resolveDate(state.currentBlister, '2026-12-01')
    expect(day).toMatchObject({ type: 'pill', pillNumber: 1 })
  })

  it('kreće od tablete 16 i ne označava ranije tablete kao popijene', () => {
    const state = onboard('2026-12-10', 16)
    expect(resolveDate(state.currentBlister, '2026-12-10')).toMatchObject({
      type: 'pill',
      pillNumber: 16,
    })
    expect(resolveDate(state.currentBlister, '2026-12-11')).toMatchObject({
      type: 'pill',
      pillNumber: 17,
    })
    expect(resolveDate(state.currentBlister, '2026-12-12')).toMatchObject({
      type: 'pill',
      pillNumber: 18,
    })
    const views = buildPillViews(state.currentBlister!, '2026-12-10', state.logs)
    expect(views[0].visualStatus).toBe('before_tracking')
    expect(views[14].visualStatus).toBe('before_tracking')
    expect(views[15].visualStatus).toBe('today')
    expect(state.logs).toHaveLength(0)
  })

  it('kreće od zadnje tablete', () => {
    const state = onboard('2026-12-01', 28)
    expect(resolveDate(state.currentBlister, '2026-12-01')).toMatchObject({
      type: 'pill',
      pillNumber: 28,
    })
    expect(resolveDate(state.currentBlister, '2026-12-02').type).toBe('cycle_complete')
  })
})

describe('veličine i rasporedi', () => {
  it('podržava 21, 24 i 28 tableta', () => {
    expect(presetConfig(21).totalPills).toBe(21)
    expect(presetConfig(24).pauseDays).toBe(4)
    expect(presetConfig(28).placeboCount).toBe(7)
  })

  it('mapira zmijoliki i ravni raspored', () => {
    const straight = takeOrderCells({
      ...presetConfig(28).layout,
      rows: 2,
      cols: 3,
      orientation: 'horizontal',
      direction: 'ltr',
      pathOrder: 'straight',
    })
    const snake = takeOrderCells({
      ...presetConfig(28).layout,
      rows: 2,
      cols: 3,
      orientation: 'horizontal',
      direction: 'ltr',
      pathOrder: 'snake',
    })
    expect(straight.map((cell) => cell.col)).toEqual([0, 1, 2, 0, 1, 2])
    expect(snake.map((cell) => cell.col)).toEqual([0, 1, 2, 2, 1, 0])
    expect(pillPositions(presetConfig(28).layout, 28).size).toBe(28)
  })
})

describe('kalendarski dani', () => {
  it('prelazi na sljedeći dan bez oslanjanja na broj klikova', () => {
    let state = onboard('2026-12-01', 1)
    state = markTaken(state, state.currentBlister!.id, 1, '2026-12-01', '2026-12-01T21:03:00.000Z')
    expect(visualStatusForPill(state.currentBlister!, 1, '2026-12-01', state.logs)).toBe('taken')
    expect(resolveDate(state.currentBlister, '2026-12-02')).toMatchObject({
      type: 'pill',
      pillNumber: 2,
    })
    expect(visualStatusForPill(state.currentBlister!, 1, '2026-12-02', state.logs)).toBe('taken')
    expect(visualStatusForPill(state.currentBlister!, 2, '2026-12-02', state.logs)).toBe('today')
  })

  it('nakon više dana ostavlja prošle tablete kao neevidentirane', () => {
    const state = onboard('2026-12-01', 1)
    expect(resolveDate(state.currentBlister, '2026-12-05')).toMatchObject({
      type: 'pill',
      pillNumber: 5,
    })
    expect(visualStatusForPill(state.currentBlister!, 1, '2026-12-05', state.logs)).toBe('unrecorded')
    expect(visualStatusForPill(state.currentBlister!, 4, '2026-12-05', state.logs)).toBe('unrecorded')
    expect(visualStatusForPill(state.currentBlister!, 5, '2026-12-05', state.logs)).toBe('today')
    expect(state.logs).toHaveLength(0)
  })

  it('računa lokalne datume preko granice mjeseca i godine', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, monthIndex: 0 })
    expect(monthMatrix(2026, 1)[0]).toBeNull()
    const state = onboard('2026-12-30', 1)
    expect(resolveDate(state.currentBlister, '2027-01-02')).toMatchObject({
      type: 'pill',
      pillNumber: 4,
    })
  })

  it('ostaje točan oko prijelaza na ljetno računanje vremena', () => {
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2)
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2)
    const state = onboard('2026-03-28', 10)
    expect(resolveDate(state.currentBlister, '2026-03-30')).toMatchObject({
      type: 'pill',
      pillNumber: 12,
    })
  })
})

describe('ručna evidencija', () => {
  it('omogućuje označavanje, propuštanje i poništavanje', () => {
    let state = onboard('2026-12-01', 1)
    const id = state.currentBlister!.id
    state = markTaken(state, id, 1, '2026-12-01')
    expect(state.logs[0].status).toBe('taken')
    state = markMissed(state, id, 1, '2026-12-01')
    expect(state.logs[0].status).toBe('missed')
    state = clearLog(state, id, 1)
    expect(state.logs).toHaveLength(0)
  })

  it('sprječava dvostruko evidentiranje iste tablete', () => {
    let state = onboard('2026-12-01', 1)
    const id = state.currentBlister!.id
    state = markTaken(state, id, 1, '2026-12-01', '2026-12-01T20:00:00.000Z')
    const again = markTaken(state, id, 1, '2026-12-01', '2026-12-01T21:00:00.000Z')
    expect(again).toBe(state)
    expect(again.logs).toHaveLength(1)
    expect(again.logs[0].takenAt).toBe('2026-12-01T20:00:00.000Z')
  })
})

describe('promjene usred blistera', () => {
  it('mijenja trenutačni položaj i čuva povijest', () => {
    let state = onboard('2026-12-01', 1)
    const id = state.currentBlister!.id
    state = markTaken(state, id, 1, '2026-12-01')
    state = changeCurrentPosition(state, 10, '2026-12-03')
    expect(resolveDate(state.currentBlister, '2026-12-01')).toMatchObject({ pillNumber: 1 })
    expect(resolveDate(state.currentBlister, '2026-12-03')).toMatchObject({ pillNumber: 10 })
    expect(state.logs).toHaveLength(1)
    expect(state.logs[0].pillNumber).toBe(1)
  })

  it('pokreće novi blister i arhivira prethodni', () => {
    let state = onboard('2026-12-01', 1)
    const firstId = state.currentBlister!.id
    state = markTaken(state, firstId, 1, '2026-12-01')
    state = archiveAndStartNew(state, 'replaced', '2026-12-04', 1)
    expect(state.archivedBlisters).toHaveLength(1)
    expect(state.archivedBlisters[0].id).toBe(firstId)
    expect(state.currentBlister?.id).not.toBe(firstId)
    expect(state.logs[0].blisterId).toBe(firstId)
    expect(resolveDate(state.currentBlister, '2026-12-04')).toMatchObject({ pillNumber: 1 })
  })
})

describe('aktivne i placebo tablete', () => {
  it('drži vrstu tablete neovisnom o statusu', () => {
    let state = onboard('2026-12-01', 21)
    const blister = state.currentBlister!
    expect(pillKindFor(blister.config, 21)).toBe('active')
    expect(pillKindFor(blister.config, 22)).toBe('placebo')
    state = markTaken(state, blister.id, 22, '2026-12-02')
    const views = buildPillViews(state.currentBlister!, '2026-12-02', state.logs)
    expect(views[21].pillKind).toBe('placebo')
    expect(views[21].visualStatus).toBe('taken')
    expect(views[20].pillKind).toBe('active')
  })
})

describe('pohrana i kopija', () => {
  it('čuva stanje kroz ponovno učitavanje', () => {
    const state = markTaken(
      onboard('2026-12-01', 1),
      onboard('2026-12-01', 1).currentBlister!.id,
      1,
      '2026-12-01',
    )
    const ready = onboard('2026-12-01', 5)
    const saved = markTaken(ready, ready.currentBlister!.id, 5, '2026-12-01')
    saveState(saved)
    const loaded = loadState(emptyState(presetConfig(28)))
    expect(loaded.onboarded).toBe(true)
    expect(loaded.currentBlister?.startingPill).toBe(5)
    expect(loaded.logs).toHaveLength(1)
    expect(localStorage.getItem(STORAGE_KEY)).toBeTruthy()
    expect(state).toBeTruthy()
  })

  it('izvozi i uvozi JSON uz validaciju', () => {
    const state = onboard('2026-12-01', 3)
    const json = exportStateJson(state)
    const imported = importStateJson(json)
    expect(imported.currentBlister?.startingPill).toBe(3)
    expect(() => importStateJson('{nije json')).toThrow()
    expect(() => importStateJson(JSON.stringify({ version: 1 }))).toThrow()
  })
})

describe('podsjetnici bez dopuštenja', () => {
  it('odlučuje o podsjetniku bez Notification API-ja', () => {
    const state = onboard('2026-12-01', 1)
    const due = shouldShowInAppReminder(state, '2026-12-01', new Date(2026, 11, 1, 21, 5))
    const early = shouldShowInAppReminder(state, '2026-12-01', new Date(2026, 11, 1, 20, 0))
    expect(due).toBe(true)
    expect(early).toBe(false)
    expect(remainingPills(state.currentBlister!, '2026-12-01', state.logs)).toBe(28)
  })
})

describe('neovisni parametri početka', () => {
  it('koristi datum i broj tablete kao odvojene vrijednosti', () => {
    const a = onboard('2026-12-01', 8)
    const b = onboard('2026-12-05', 8)
    expect(resolveDate(a.currentBlister, '2026-12-01')).toMatchObject({ pillNumber: 8 })
    expect(resolveDate(b.currentBlister, '2026-12-05')).toMatchObject({ pillNumber: 8 })
    expect(resolveDate(b.currentBlister, '2026-12-06')).toMatchObject({ pillNumber: 9 })
  })
})
