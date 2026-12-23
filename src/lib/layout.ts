import type { Direction, LayoutConfig } from './types'

export interface GridCell {
  row: number
  col: number
}

function range(start: number, end: number, step: number): number[] {
  const values: number[] = []
  if (step > 0) {
    for (let i = start; i <= end; i += step) values.push(i)
  } else {
    for (let i = start; i >= end; i += step) values.push(i)
  }
  return values
}

function columnOrder(cols: number, direction: Direction): number[] {
  return direction === 'rtl' ? range(cols - 1, 0, -1) : range(0, cols - 1, 1)
}

function rowOrder(rows: number, direction: Direction): number[] {
  return direction === 'btt' ? range(rows - 1, 0, -1) : range(0, rows - 1, 1)
}

export function takeOrderCells(layout: LayoutConfig): GridCell[] {
  const { rows, cols, orientation, direction, pathOrder } = layout
  const cells: GridCell[] = []

  if (orientation === 'vertical') {
    const colsSeq = columnOrder(cols, direction)
    const topToBottom = direction === 'ttb'
    colsSeq.forEach((col, lineIndex) => {
      let rowsSeq = topToBottom ? range(0, rows - 1, 1) : range(rows - 1, 0, -1)
      if (pathOrder === 'snake' && lineIndex % 2 === 1) {
        rowsSeq = [...rowsSeq].reverse()
      }
      for (const row of rowsSeq) cells.push({ row, col })
    })
    return cells
  }

  const rowsSeqBase = rowOrder(rows, direction)
  const rightToLeft = direction === 'rtl'
  rowsSeqBase.forEach((row, lineIndex) => {
    let colsSeq = rightToLeft ? range(cols - 1, 0, -1) : range(0, cols - 1, 1)
    if (pathOrder === 'snake' && lineIndex % 2 === 1) {
      colsSeq = [...colsSeq].reverse()
    }
    for (const col of colsSeq) cells.push({ row, col })
  })
  return cells
}

export function pillPositions(layout: LayoutConfig, totalPills: number): Map<number, GridCell> {
  const order = takeOrderCells(layout)
  const map = new Map<number, GridCell>()
  for (let pill = 1; pill <= totalPills; pill += 1) {
    const cell = order[pill - 1]
    if (cell) map.set(pill, cell)
  }
  return map
}

export function cellKey(cell: GridCell): string {
  return `${cell.row}:${cell.col}`
}
