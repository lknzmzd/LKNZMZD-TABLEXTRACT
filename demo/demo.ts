import { parse } from './parse'
const paths: Record<string, string> = {
  open: 'M3 4h18v16H3ZM3 10h18M10 10v10',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  clipboard: 'M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7M16 5h2a2 2 0 0 1 2 2v2M8 3h8v4H8ZM13 12h9v10h-9Z',
  truck:
    'M2 5h12v12H9m-4 0H2V5m12 4h5l3 4v4h-2m-5 0h-1M9 18a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0m11 0a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0',
  boxes: 'm12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5V13',
  lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
}
for (const el of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const path = document.createElementNS(svg.namespaceURI, 'path')
  path.setAttribute('d', paths[el.dataset.icon!])
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.append(path)
  el.append(svg)
}
const byId = (s: string) => document.getElementById(s)!
const open = () => document.dispatchEvent(new Event('demo-open'))
function pick(node: HTMLElement) {
  const active = document.body.classList.contains('has-tool')
  const send = () => document.dispatchEvent(new CustomEvent('demo-select', { detail: node }))
  if (active) send()
  else {
    open()
    requestAnimationFrame(() => requestAnimationFrame(send))
  }
}
byId('open').onclick = () => open()
byId('guide').onclick = () => (byId('instructions') as HTMLDialogElement).showModal()
document.querySelector('main')!.addEventListener('click', (e) => {
  if (!(e.target instanceof Element)) return
  const t = e.target.closest('.sample')?.querySelector('table')
  if (t) pick(t)
})
const dialog = byId('importer') as HTMLDialogElement
const field = dialog.querySelector('textarea')!
const error = dialog.querySelector('.error')!
byId('paste').onclick = () => {
  error.textContent = ''
  dialog.showModal()
  field.focus()
}
byId('cancel').onclick = () => dialog.close()
byId('import-form').onsubmit = (e) => {
  e.preventDefault()
  try {
    const rows = parse(field.value)
    const container = document.createElement('article')
    container.className = 'sample'
    const header = document.createElement('header')
    const title = document.createElement('h2')
    title.textContent = 'Pasted table'
    const use = document.createElement('button')
    use.className = 'use'
    use.textContent = 'Select'
    const remove = document.createElement('button')
    remove.textContent = 'Remove'
    remove.onclick = (e) => {
      e.stopPropagation()
      container.remove()
      byId('table-count').textContent = '2 sample tables'
      if (document.body.classList.contains('has-tool')) pick(document.querySelector('table')!)
    }
    header.append(title, use, remove)
    const scroller = document.createElement('div')
    scroller.className = 'scroller'
    const table = document.createElement('table')
    table.setAttribute('aria-label', 'Pasted table')
    const head = table.createTHead(),
      body = table.createTBody()
    const headers = (byId('has-headers') as HTMLInputElement).checked
    rows.forEach((values, i) => {
      const h = i === 0 && headers
      const row = (h ? head : body).insertRow()
      for (const value of values) {
        const c = document.createElement(h ? 'th' : 'td')
        c.textContent = value
        if (!value) c.style.height = '12px'
        row.append(c)
      }
    })
    scroller.appendChild(table)
    container.append(header, scroller)
    byId('custom').replaceChildren(container)
    byId('table-count').textContent = '3 tables'
    dialog.close()
    field.value = ''
    pick(table)
  } catch (e) {
    error.textContent = e instanceof Error ? e.message : 'Check the table and try again.'
  }
}
