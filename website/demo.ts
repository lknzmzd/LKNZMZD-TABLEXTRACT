import { parse } from '../demo/parse'
import { createFile, download } from '../src/export'
import { defaults, layout, type Format, type Grid } from '../src/grid'

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const table = document.querySelector('table')!
const sample = table.cloneNode(true) as HTMLTableElement
const initial: Grid = {
  rows: Array.from(table.rows, (row) => Array.from(row.cells, (cell) => cell.textContent.trim())),
  headerRows: 1,
  width: table.rows[0].cells.length,
  merges: [],
}
const dialog = byId<HTMLDialogElement>('importer')
const data = byId<HTMLTextAreaElement>('data')
const headings = byId<HTMLInputElement>('headings')
const save = byId<HTMLButtonElement>('download')
const status = byId('status')
const formats = document.querySelectorAll<HTMLButtonElement>('[data-format]')
let grid = initial
let format: Format = 'xlsx'

// Bound DOM work on large imports. The file uses every cell in the parsed grid.
function display(next: Grid) {
  grid = next
  const pasted = grid !== initial
  byId('live').hidden = pasted
  byId('reset').hidden = !pasted
  byId('summary').hidden = !pasted
  byId('table-name').textContent = pasted ? 'Your table' : 'Product sales'
  status.textContent = ''
  table.classList.toggle('custom', pasted)
  if (pasted) {
    table.replaceChildren()
    const head = grid.headerRows ? table.createTHead() : undefined
    const body = table.createTBody()
    for (const [index, row] of grid.rows.slice(0, 5).entries()) {
      const rowIsHead = head && index === 0
      const tr = (rowIsHead ? head : body).insertRow()
      for (const text of row.slice(0, 8)) {
        const cell = document.createElement(rowIsHead ? 'th' : 'td')
        cell.textContent = text
        tr.append(cell)
      }
    }
    const count = grid.rows.length - grid.headerRows
    const clipped = grid.rows.length > 5 || grid.width > 8
    byId('summary').textContent =
      count +
      ' data row' +
      (count === 1 ? '' : 's') +
      ' × ' +
      grid.width +
      ' column' +
      (grid.width === 1 ? '' : 's') +
      (clipped ? ' · Partial preview. The file includes all cells.' : '')
  } else {
    table.replaceChildren(...Array.from(sample.children, (el) => el.cloneNode(true)))
  }
  table.parentElement!.scrollTo(0, 0)
  save.focus({ preventScroll: true })
  table.closest('section')!.scrollIntoView({ block: 'nearest' })
}
byId('reset').onclick = () => display(initial)
byId('paste').onclick = () => dialog.showModal()
byId('cancel').onclick = () => dialog.close()
dialog.onclose = () => {
  data.value = ''
  byId('error').textContent = ''
  headings.checked = true
}
byId('preview').onclick = () => {
  try {
    const rows = parse(data.value)
    if (headings.checked && rows.length === 1)
      throw Error('Add a data row or clear the headings checkbox.')
    const next = layout(
      rows.map((row, i) => ({
        heading: headings.checked && i === 0,
        cells: row.map((value) => ({ value })),
      })),
    )
    dialog.close()
    display(next)
  } catch (e) {
    byId('error').textContent = e instanceof Error ? e.message : 'Check the pasted text.'
  }
}
for (const button of formats) {
  button.disabled = false
  button.onclick = () => {
    format = button.dataset.format as Format
    for (const item of formats) item.setAttribute('aria-pressed', String(item === button))
    save.querySelector('span')!.textContent = 'Download ' + button.textContent.trim()
    status.textContent = ''
  }
}
save.onclick = () => {
  try {
    const name = (grid === initial ? 'product-sales.' : 'table.') + format
    download(createFile(grid, { ...defaults, format }), name, document.body)
    status.textContent = 'Download requested · ' + name
  } catch (e) {
    status.textContent = e instanceof Error ? e.message : 'Try a different format.'
  }
}
save.disabled = false
byId<HTMLButtonElement>('paste').disabled = false
byId('live').hidden = false
