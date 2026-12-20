import { layout, type Grid, type SourceRow } from './grid'

const tableSelector = 'table,[role="grid"],[role="table"],[role="treegrid"]'
const rowSelector = 'tr,[role="row"]'
const cellSelector = 'th,td,[role="cell"],[role="gridcell"],[role="columnheader"],[role="rowheader"]'
const ignore =
  'script,style,noscript,template,textarea,input,select,iframe,object,embed,[contenteditable]:not([contenteditable="false"])'
export type Candidate = { node: HTMLElement; name: string }

function displayed(el: Element) {
  const style = getComputedStyle(el)
  return style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse'
}
function rendered(el: Element) {
  return displayed(el) && (el.getClientRects().length > 0 || getComputedStyle(el).display === 'contents')
}

// Never include form values or a second, nested table in the parent cell.
function textOf(el: HTMLElement): string {
  if (el.matches(ignore) || el.isContentEditable) return ''
  if (!el.querySelector(tableSelector + ',' + ignore + ',img')) {
    const text = el.innerText ?? el.textContent ?? ''
    return text || el.getAttribute('aria-label') || ''
  }
  const parts: string[] = []
  function append(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent ?? '')
      return
    }
    if (!(node instanceof Element) || node.matches(ignore + ',' + tableSelector) || !displayed(node))
      return
    if (node.tagName === 'BR') {
      parts.push('\n')
      return
    }
    if (node instanceof HTMLImageElement) {
      parts.push(node.alt)
      return
    }
    const block = ['block', 'flex', 'grid', 'list-item'].includes(getComputedStyle(node).display)
    if (block && parts.length && !parts.at(-1)?.endsWith('\n')) parts.push('\n')
    node.childNodes.forEach(append)
    if (block && parts.length && !parts.at(-1)?.endsWith('\n')) parts.push('\n')
  }
  el.childNodes.forEach(append)
  return parts.join('').trim() || el.getAttribute('aria-label') || ''
}
function nameOf(node: HTMLElement, index: number) {
  const tree = node.getRootNode() as Document | ShadowRoot
  const aria = node
    .getAttribute('aria-labelledby')
    ?.split(/\s+/)
    .map((id) => tree.getElementById(id)?.innerText)
    .join(' ')
  const caption = node.querySelector<HTMLElement>(':scope > caption')?.innerText
  let heading = ''
  let current: HTMLElement | null = node
  for (let n = 0; n < 3 && current && !heading; n++, current = current.parentElement) {
    const prev = current.previousElementSibling
    if (prev instanceof HTMLElement && prev.matches('h1,h2,h3,h4,h5,h6')) heading = prev.innerText
  }
  return (
    (caption || node.getAttribute('aria-label') || aria || heading || 'Table ' + (index + 1))
      .replace(/\s+/gu, ' ')
      .trim()
      .slice(0, 100) || 'Table ' + (index + 1)
  )
}

// Inspect only reachable open component roots. The injected preview is never a source.
function* tables(exclude?: HTMLElement) {
  const pending: (Document | ShadowRoot)[] = [document]
  while (pending.length) {
    const tree = pending.shift()!
    const walker = document.createTreeWalker(tree, NodeFilter.SHOW_ELEMENT)
    let el: Node | null
    while ((el = walker.nextNode())) {
      if (!(el instanceof Element) || el === exclude) continue
      if (el.shadowRoot) pending.push(el.shadowRoot)
      if (el instanceof HTMLElement && el.matches(tableSelector)) yield el
    }
  }
}

export function scan(exclude?: HTMLElement): Candidate[] {
  const entries: Candidate[] = []
  const names = new Set<string>()
  for (const node of tables(exclude)) {
    if (!rendered(node) || !node.querySelector(rowSelector)) continue
    const base = nameOf(node, entries.length)
    let name = base
    for (let i = 2; names.has(name); i++) name = base + ' (' + i + ')'
    names.add(name)
    entries.push({ name, node })
  }
  return entries
}

function positive(value: string | null) {
  const n = Number(value)
  return n > 0 && Number.isSafeInteger(n) ? n : undefined
}

export function readTable(node: HTMLElement): { grid: Grid; partial: boolean } {
  if (!node.isConnected || !rendered(node))
    throw new Error('The source has changed. Rescan to update the table list.')
  const html = node instanceof HTMLTableElement
  const all = html
    ? Array.from(node.rows)
    : Array.from(node.querySelectorAll<HTMLElement>(rowSelector)).filter(
        (r) => r.closest(tableSelector) === node,
      )
  if (all.length > 250000) throw new Error('Too many rows. Filter the source table and rescan.')
  // Browser row order and section boundaries matter for rowspan="0".
  const end: number[] = [],
    before = [0]
  const visible = all.map(rendered)
  const section = all.map((row) => (html ? row.parentElement : row.closest('[role="rowgroup"]')))
  for (let i = all.length - 1; i >= 0; i--) {
    end[i] = section[i + 1] !== section[i] ? i + 1 : (end[i + 1] ?? all.length)
  }
  for (const show of visible) before.push(before.at(-1)! + Number(show))
  const rows: SourceRow[] = []
  let count = 0,
    chars = 0,
    partial = false
  for (const [i, row] of all.entries()) {
    if (!visible[i]) continue
    const cells = (
      row instanceof HTMLTableRowElement
        ? Array.from(row.cells)
        : Array.from(row.querySelectorAll<HTMLElement>(cellSelector)).filter(
            (c) => c.closest(rowSelector) === row && c.closest(tableSelector) === node,
          )
    ).filter((cell) => rendered(cell) || cell.getClientRects().length > 0)
    count += cells.length
    if (count > 250000) throw new Error('Too many cells. Filter the source table and rescan.')
    const heading =
      row.parentElement?.tagName === 'THEAD' ||
      (cells.length > 0 &&
        cells.every((c, j) => {
          if (c.matches('[role="columnheader"]')) return true
          if (c.matches('[scope="row"],[scope="rowgroup"],[role="rowheader"]')) return false
          if (c.tagName === 'TH') return true
          // A blank corner above row labels is often a TD, even across several
          // tiers. All remaining cells must still be column headings.
          return (
            j === 0 &&
            cells.length > 1 &&
            c.tagName === 'TD' &&
            !c.childElementCount &&
            !c.textContent?.trim() &&
            !c.getAttribute('aria-label')?.trim()
          )
        }))
    const rowStart = positive(row.getAttribute('aria-colindex'))
    rows.push({
      heading,
      cells: cells.map((cell, j) => {
        const native = cell instanceof HTMLTableCellElement
        const span = native
          ? cell.rowSpan
          : cell.getAttribute('aria-rowspan') === '0'
            ? 0
            : (positive(cell.getAttribute('aria-rowspan')) ?? 1)
        const stop = span === 0 ? end[i] : Math.min(i + span, end[i])
        const down = before[stop] - before[i]
        const across = native ? cell.colSpan : (positive(cell.getAttribute('aria-colspan')) ?? 1)
        const pos = positive(cell.getAttribute('aria-colindex')) ?? (j === 0 ? rowStart : undefined)
        // visibility:hidden still occupies space. Export an empty field to keep subsequent cells aligned.
        const value = displayed(cell) ? textOf(cell) : ''
        chars += value.length
        if (chars > 12000000) throw new Error('Too much text. Filter the source table and rescan.')
        return { value, down, across, column: pos ? pos - 1 : undefined }
      }),
    })
    const rowIndex = positive(row.getAttribute('aria-rowindex'))
    if (rowIndex && rowIndex !== rows.length) partial = true
  }
  const grid = layout(rows, () => {
    partial = true
  })
  const total = Number(node.getAttribute('aria-rowcount')),
    cols = Number(node.getAttribute('aria-colcount'))
  return {
    grid,
    partial: partial || total === -1 || total > rows.length || cols === -1 || cols > grid.width,
  }
}
