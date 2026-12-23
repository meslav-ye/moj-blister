import type { BlisterConfig, LayoutConfig } from './types'

export const DEFAULT_ACTIVE_COLOR = '#F4EFE4'
export const DEFAULT_PLACEBO_COLOR = '#E7C9C4'

export function defaultLayout(totalPills: number): LayoutConfig {
  if (totalPills === 21) {
    return baseLayout(7, 3)
  }
  if (totalPills === 24) {
    return baseLayout(6, 4)
  }
  if (totalPills === 28) {
    return baseLayout(7, 4)
  }
  const cols = totalPills <= 21 ? 3 : 4
  const rows = Math.ceil(totalPills / cols)
  return baseLayout(rows, cols)
}

function baseLayout(rows: number, cols: number): LayoutConfig {
  return {
    rows,
    cols,
    orientation: 'vertical',
    direction: 'btt',
    pathOrder: 'straight',
    showNumbers: true,
    showWeekdays: true,
    activeColor: DEFAULT_ACTIVE_COLOR,
    placeboColor: DEFAULT_PLACEBO_COLOR,
  }
}

export function presetConfig(totalPills: 21 | 24 | 28): BlisterConfig {
  if (totalPills === 21) {
    return {
      brandName: '',
      totalPills: 21,
      activeCount: 21,
      placeboCount: 0,
      placeboPlacement: 'end',
      customPlaceboPills: [],
      pauseDays: 7,
      usualIntakeTime: '21:00',
      layout: defaultLayout(21),
    }
  }
  if (totalPills === 24) {
    return {
      brandName: '',
      totalPills: 24,
      activeCount: 24,
      placeboCount: 0,
      placeboPlacement: 'end',
      customPlaceboPills: [],
      pauseDays: 4,
      usualIntakeTime: '21:00',
      layout: defaultLayout(24),
    }
  }
  return {
    brandName: '',
    totalPills: 28,
    activeCount: 21,
    placeboCount: 7,
    placeboPlacement: 'end',
    customPlaceboPills: [],
    pauseDays: 0,
    usualIntakeTime: '21:00',
    layout: defaultLayout(28),
  }
}

export function customConfig(totalPills: number): BlisterConfig {
  const safeTotal = Math.min(42, Math.max(1, Math.round(totalPills)))
  return {
    brandName: '',
    totalPills: safeTotal,
    activeCount: safeTotal,
    placeboCount: 0,
    placeboPlacement: 'end',
    customPlaceboPills: [],
    pauseDays: 0,
    usualIntakeTime: '21:00',
    layout: defaultLayout(safeTotal),
  }
}

export function placeboNumbers(config: BlisterConfig): number[] {
  if (config.placeboCount <= 0) return []
  if (config.placeboPlacement === 'custom') {
    return [...new Set(config.customPlaceboPills)]
      .filter((n) => n >= 1 && n <= config.totalPills)
      .sort((a, b) => a - b)
  }
  if (config.placeboPlacement === 'start') {
    return Array.from({ length: config.placeboCount }, (_, i) => i + 1)
  }
  const start = config.totalPills - config.placeboCount + 1
  return Array.from({ length: config.placeboCount }, (_, i) => start + i)
}

export function pillKindFor(config: BlisterConfig, pillNumber: number): 'active' | 'placebo' {
  return placeboNumbers(config).includes(pillNumber) ? 'placebo' : 'active'
}

export function normalizeConfig(config: BlisterConfig): BlisterConfig {
  const totalPills = Math.min(42, Math.max(1, Math.round(config.totalPills)))
  let placeboCount = Math.min(totalPills, Math.max(0, Math.round(config.placeboCount)))
  let customPlaceboPills = config.customPlaceboPills
  if (config.placeboPlacement === 'custom') {
    customPlaceboPills = [...new Set(customPlaceboPills)]
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= totalPills)
      .sort((a, b) => a - b)
    placeboCount = customPlaceboPills.length
  }
  const activeCount = totalPills - placeboCount
  const rows = Math.max(1, Math.round(config.layout.rows))
  const cols = Math.max(1, Math.round(config.layout.cols))
  const layout = {
    ...config.layout,
    rows: rows * cols >= totalPills ? rows : Math.ceil(totalPills / cols),
    cols,
  }
  return {
    ...config,
    brandName: config.brandName.trim(),
    totalPills,
    activeCount,
    placeboCount,
    customPlaceboPills,
    pauseDays: Math.min(21, Math.max(0, Math.round(config.pauseDays))),
    layout,
  }
}
