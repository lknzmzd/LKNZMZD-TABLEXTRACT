export type Format = 'xlsx' | 'csv' | 'json' | 'tsv'
export interface Options {
  format: Format
  clean: boolean
  skipEmpty: boolean
  headers: boolean
  structured: boolean
  csvSeparator?: ',' | ';'
}
export const defaults: Options = {
  format: 'xlsx',
  clean: false,
  skipEmpty: false,
  headers: true,
  structured: false,
  csvSeparator: ',',
}
export type Cell = { value: string; down?: number; across?: number; column?: number }
export type SourceRow = { cells: Cell[]; heading: boolean }
export type Merge = { row: number; column: number; height: number; width: number }
export type Grid = {
  rows: string[][]
  width: number
  headerRows: number
  merges: Merge[]
}
export const LIMIT = 250_000
export const MAX_TEXT = 12_000_000
const large = () =>
  new Error('This table is too large to process safely. Filter it on the page, then rescan.')

// Internal rectangle: each covered coordinate carries the anchor's text. Merge
// metadata allows XLSX and structured JSON to reconstruct the original cells.
export function layout(source: SourceRow[], onMissingColumn?: () => void): Grid {
  const height = source.length
  if (height > LIMIT) throw large()
  const rows: string[][] = Array.from({ length: height }, () => [])
  const merges: Merge[] = []
  let width = 0,
    headerRows = 0,
    chars = 0
  for (const [r, row] of source.entries()) {
    if (headerRows === r && row.heading) headerRows++
    let c = 0
    for (const cell of row.cells) {
      const w = Math.max(1, Math.floor(cell.across || 1))
      const h = Math.min(height - r, Math.max(1, Math.floor(cell.down || 1)))
      if (cell.column !== undefined) {
        if (cell.column < c || !Number.isInteger(cell.column))
          throw new Error('These column positions overlap. Check the original table.')
        // An explicitly skipped ARIA column can be absent or covered by a row span.
        if (cell.column > 16383) throw large()
        if (onMissingColumn)
          for (let j = c; j < cell.column; j++) {
            if (rows[r][j] === undefined) {
              onMissingColumn()
              break
            }
          }
        c = cell.column
      } else {
        while (rows[r][c] !== undefined) c++
      }
      width = Math.max(width, c + w)
      chars += cell.value.length * h * w
      if (width > 16384 || width * height > LIMIT || chars > MAX_TEXT) throw large()
      if (h * w > 1) merges.push({ row: r, column: c, height: h, width: w })
      for (let i = r; i < r + h; i++) {
        for (let j = c; j < c + w; j++) {
          if (rows[i][j] !== undefined)
            throw new Error('The table has overlapping merged cells. Check the source layout.')
          rows[i][j] = cell.value
        }
      }
      c += w
    }
  }
  if (!width) throw new Error('No visible cells. Expand the table and rescan.')
  for (const row of rows) {
    for (let i = 0; i < width; i++) row[i] ??= ''
  }
  return { rows, width, headerRows, merges }
}

export interface Selection {
  query: string
  excluded: ReadonlySet<number>
}

export function prepare(input: Grid, opts: Options, firstAsHeader = false, selection?: Selection): Grid {
  const needle = selection?.query.trim().normalize('NFC').toLowerCase()
  const omit = selection?.excluded
  // Prefix counts remap a merge even when its original anchor is excluded.
  const columns = [0]
  for (let c = 0; c < input.width; c++) columns.push(columns[c] + Number(!omit?.has(c)))
  const width = columns[input.width]
  if (!width) throw new Error('Choose at least one column.')
  const headers = input.headerRows || (firstAsHeader ? 1 : 0)
  const rows: string[][] = []
  const counts = [0]
  let headerRows = 0
  for (const [i, raw] of input.rows.entries()) {
    const chosen = omit?.size ? raw.filter((_, c) => !omit.has(c)) : raw
    const row = opts.clean ? chosen.map((s) => s.replace(/\s+/gu, ' ').trim()) : chosen
    const heading = i < headers
    const matches = heading
      ? opts.headers
      : !needle || row.some((s) => s.normalize('NFC').toLowerCase().includes(needle))
    if (matches && (!opts.skipEmpty || row.some((s) => s.trim()))) {
      rows.push(row)
      if (heading) headerRows++
    }
    counts.push(rows.length)
  }
  const merges: Merge[] = []
  for (const m of input.merges) {
    const row = counts[m.row]
    const height = counts[m.row + m.height] - row
    const column = columns[m.column]
    const span = columns[m.column + m.width] - column
    if (height * span > 1) merges.push({ row, height, column, width: span })
  }
  return { rows, width, headerRows, merges }
}

export function mergeMap(grid: Grid) {
  const map = new Map<number, Merge | null>()
  for (const m of grid.merges) {
    for (let r = m.row; r < m.row + m.height; r++)
      for (let c = m.column; c < m.column + m.width; c++)
        map.set(r * grid.width + c, r === m.row && c === m.column ? m : null)
  }
  return map
}

export function letters(column: number) {
  let s = ''
  do {
    s = String.fromCharCode(65 + (column % 26)) + s
    column = Math.floor(column / 26) - 1
  } while (column >= 0)
  return s
}
export function a1(m: Merge) {
  return letters(m.column) + (m.row + 1) + ':' + letters(m.column + m.width - 1) + (m.row + m.height)
}
