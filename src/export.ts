import { a1, mergeMap, type Grid, type Options } from './grid'
import { workbook } from './xlsx'

export function safeName(title: string) {
  const clean = title
    .normalize('NFC')
    .replace(/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/g, ' ')
    .trim()
    .replace(/\s+/gu, '-')
    .replace(/^[.\-]+/, '')
    .slice(0, 100)
    .replace(/[.\-]+$/, '')
  if (!clean) return 'table'
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(clean) ? 'table-' + clean : clean
}

export function downloadName(title: string, custom: string, format: Options['format'], multi = false) {
  const base = custom
    .trim()
    .replace(/\.(xlsx|csv|json|tsv)$/i, '')
    .trim()
  return (base ? safeName(base) : safeName(title) + (multi ? '-workbook' : '')) + '.' + format
}

export function protect(value: string) {
  // Plain text spreadsheets may execute these prefixes on import.
  if (/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value) && !value.startsWith('+')) return value
  return /^[\s\u0000-\u001f\u200b-\u200f\ufeff]*[=+@\-＝＋＠－]/u.test(value) ? "'" + value : value
}
export function separated(grid: Grid, delimiter: ',' | ';' | '\t') {
  function one(value: string) {
    const s = protect(value)
    return (s === '' && grid.width === 1) ||
      s.includes(delimiter) ||
      /["\r\n]/.test(s) ||
      /^\s|\s$/u.test(s)
      ? '"' + s.replaceAll('"', '""') + '"'
      : s
  }
  return grid.rows.map((row) => row.map(one).join(delimiter)).join('\r\n')
}

export function columnLabels(grid: Grid, headerRows = grid.headerRows) {
  const headers = grid.rows.slice(0, headerRows)
  const used = new Set<string>()
  const counters = new Map<string, number>()
  return Array.from({ length: grid.width }, (_, c) => {
    const segments = headers.map((row) => row[c].trim()).filter((v, i, a) => v && a[i - 1] !== v)
    const base = segments.join(' / ') || 'Column ' + (c + 1)
    let key = base,
      n = counters.get(base) ?? 1
    while (used.has(key)) key = base + ' (' + ++n + ')'
    counters.set(base, n)
    used.add(key)
    return key
  })
}
export function jsonText(grid: Grid, structured: boolean) {
  if (structured) {
    const map = mergeMap(grid)
    return JSON.stringify(
      {
        headerRows: grid.headerRows,
        columns: grid.width,
        merges: grid.merges.map(a1),
        rows: grid.rows.map((row, i) =>
          row.map((v, j) => (map.get(i * grid.width + j) === null ? null : v)),
        ),
      },
      null,
      2,
    )
  }
  if (!grid.headerRows) return JSON.stringify(grid.rows, null, 2)
  const keys = columnLabels(grid)
  if (grid.rows.length === grid.headerRows)
    throw new Error('No data rows. Use Grid JSON to keep the headers.')
  const keyLength = keys.reduce((sum, k) => sum + k.length, 0)
  if (keyLength * (grid.rows.length - grid.headerRows) > 24_000_000)
    throw new Error('Repeated keys would create a very large file. Use Grid JSON instead.')
  return JSON.stringify(
    grid.rows
      .slice(grid.headerRows)
      .map((row) => Object.fromEntries(keys.map((key, c) => [key, row[c]]))),
    null,
    2,
  )
}

export function createFile(grid: Grid, opts: Options) {
  if (!grid.rows.length) throw new Error('No rows to export. Review your options.')
  switch (opts.format) {
    case 'xlsx':
      return new Blob([workbook(grid)], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
    case 'json':
      return new Blob([jsonText(grid, opts.structured)], { type: 'application/json;charset=utf-8' })
    case 'csv':
      return new Blob(['\ufeff', separated(grid, opts.csvSeparator === ';' ? ';' : ',') + '\r\n'], {
        type: 'text/csv;charset=utf-8',
      })
    case 'tsv':
      return new Blob(['\ufeff', separated(grid, '\t') + '\r\n'], {
        type: 'text/tab-separated-values;charset=utf-8',
      })
  }
}

export function download(blob: Blob, name: string, root: ShadowRoot | HTMLElement) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = name
  link.href = url
  root.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export async function copyTSV(grid: Grid, root: ShadowRoot) {
  const text = separated(grid, '\t')
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Older and non-secure pages can lack the async Clipboard API.
    const active = root.activeElement
    const input = document.createElement('textarea')
    input.style.cssText = 'position:fixed;left:-10000px;top:0'
    root.appendChild(input)
    try {
      input.value = text
      input.select()
      if (!document.execCommand('copy')) throw new Error('Clipboard unavailable. Download TSV instead.')
    } finally {
      input.remove()
      if (active instanceof HTMLElement) active.focus()
    }
  }
}
