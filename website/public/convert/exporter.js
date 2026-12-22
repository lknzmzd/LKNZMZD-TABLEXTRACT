'use strict'
;(() => {
  const byId = (id) => document.getElementById(id)
  const sample = byId('sample')
  const table = byId('sample-table')
  const file = byId('file')
  const dialog = byId('importer')
  const data = dialog.querySelector('textarea')
  const error = dialog.querySelector('[role=alert]')
  const engine = window.TXEngine
  const samples = {
    orders: engine.rows(Array.from(table.rows, (r) => Array.from(r.cells, (c) => c.textContent))),
    inventory: engine.rows([
      ['ID', 'Equipment', 'Zone', 'Units'],
      ['001', 'Forklift', 'A-01', '12'],
      ['002', 'Pallet truck', 'A-04', '24'],
      ['003', 'Conveyor', 'B-02', '6'],
      ['004', 'AGV-01', 'B-05', '8'],
      ['005', 'Barcode scanner', 'C-01', '36'],
    ]),
    shipments: engine.rows([
      ['City', 'Inbound', 'Outbound', 'Pallets'],
      ['Berlin', '42', '35', '98'],
      ['Warsaw', '38', '41', '114'],
      ['Zürich', '26', '32', '86'],
      ['Baku', '16', '31', '76'],
      ['London', '45', '27', '112'],
    ]),
  }
  let grid = samples.orders,
    format = 'xlsx',
    title = 'Recent orders',
    timer,
    filename = ''
  function tell(s) {
    const n = byId('result')
    n.hidden = false
    n.textContent = s
    clearTimeout(timer)
    timer = setTimeout(() => {
      n.hidden = true
    }, 3500)
  }
  function render() {
    const personal = sample.value === 'mine'
    grid = samples[sample.value]
    title = sample.selectedOptions[0].text
    byId('table-name').textContent = title
    byId('import-actions').hidden = !personal
    byId('sample-label').hidden = personal
    table.setAttribute('aria-label', title)
    table.replaceChildren()
    table.className = personal ? 'personal' : ''
    const head = table.createTHead(),
      body = table.createTBody()
    const n = grid.rows.length - grid.headerRows
    const limit = personal ? Math.max(1, Math.min(100, Math.floor(1500 / grid.width))) : 5
    const used = grid.rows.slice(0, limit + grid.headerRows)
    const flag = ['de', 'fr', 'it', 'es', 'pl']
    const badges = { Delivered: 'green', 'In transit': 'blue', Pending: 'amber' }
    for (const [index, row] of used.entries()) {
      const top = index < grid.headerRows,
        tr = (top ? head : body).insertRow()
      for (const [i, value] of row.entries()) {
        const cell = document.createElement(top ? 'th' : 'td')
        if (sample.value === 'orders' && !top) {
          if (i === 1) {
            const f = document.createElement('span')
            f.className = 'flag ' + flag[index - 1]
            cell.append(f)
          }
          if (i === 2) {
            const b = document.createElement('span')
            b.className = 'badge ' + badges[value]
            b.textContent = value
            cell.append(b)
            tr.append(cell)
            continue
          }
        }
        cell.append(document.createTextNode(value.length > 180 ? value.slice(0, 180) + '…' : value))
        if (value.length > 30) cell.title = value.slice(0, 1800)
        tr.append(cell)
      }
    }
    byId('summary').textContent =
      n +
      (n === 1 ? ' row' : ' rows') +
      ' × ' +
      grid.width +
      (grid.width === 1 ? ' column' : ' columns') +
      (limit < n ? ' · Showing ' + limit : '')
    // Profile the complete imported dataset, not just the visible preview.
    if (personal) {
      let empty = 0
      let duplicate = 0
      const seen = new Set()
      for (let i = grid.headerRows; i < grid.rows.length; i++) {
        const row = grid.rows[i]
        for (const value of row) if (!value.trim()) empty++
        const key = JSON.stringify(row)
        if (seen.has(key)) duplicate++
        else seen.add(key)
      }
      byId('summary').textContent +=
        ' · ' + empty + ' empty cells · ' + duplicate + ' duplicate rows'
    }
    byId('result').hidden = true
    table.closest('.grid-window').scrollTo(0, 0)
  }
  sample.addEventListener('change', render)
  document.querySelectorAll('[data-format]').forEach((b) =>
    b.addEventListener('click', () => {
      format = b.dataset.format
      document
        .querySelectorAll('[data-format]')
        .forEach((other) => other.setAttribute('aria-pressed', String(other === b)))
      byId('result').hidden = true
    }),
  )
  byId('export').onclick = () => {
    try {
      engine.save(grid, title, format)
      tell(format.toUpperCase() + ' download requested')
    } catch (e) {
      tell(e.message)
    }
  }
  byId('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(engine.tsv(grid))
      tell('TSV copied to clipboard')
    } catch {
      tell('Clipboard unavailable. Choose TSV and export instead.')
    }
  }
  let importedText = '',
    pending
  function clearTransfer() {
    if (!pending) return
    clearTimeout(pending.timeout)
    pending = null
  }
  window.addEventListener('message', (e) => {
    if (!pending || e.origin !== location.origin || e.source !== pending.tab || e.data !== 'tx-ready')
      return
    pending.tab.postMessage(
      { type: 'tx-data', text: pending.text, headers: pending.headers },
      location.origin,
    )
    clearTransfer()
  })
  byId('advanced').onclick = () => {
    clearTransfer()
    if (!samples.mine || !importedText) {
      tell('Import your own table before opening the advanced workspace.')
      return
    }
    const tab = window.open('/app/#import', '_blank')
    if (!tab) {
      tell('Allow a new tab or paste directly in the web app.')
      return
    }
    pending = {
      tab,
      text: importedText,
      headers: samples.mine.headerRows === 1,
      timeout: setTimeout(() => {
        clearTransfer()
        tell('Transfer expired. Paste directly in the web app.')
      }, 15000),
    }
  }
  byId('remove').onclick = () => {
    clearTransfer()
    importedText = ''
    delete samples.mine
    sample.querySelector('[value=mine]')?.remove()
    sample.value = 'orders'
    render()
    tell('Imported data removed')
  }
  let task = 0
  function reset() {
    ++task
    file.value = ''
    data.value = ''
    filename = ''
    byId('filename').textContent = 'No file selected'
    byId('headers').checked = true
    error.textContent = ''
    dialog.querySelector('[type=submit]').disabled = false
  }
  dialog.addEventListener('close', reset)
  document.querySelectorAll('[data-import]').forEach(
    (b) =>
      (b.onclick = () => {
        reset()
        dialog.showModal()
        if (b.classList.contains('import')) file.click()
      }),
  )
  byId('browse').onclick = () => file.click()
  file.onchange = async () => {
    const selected = file.files[0]
    if (!selected) return
    const id = ++task
    data.value = ''
    filename = ''
    error.textContent = ''
    byId('filename').textContent = 'No file selected'
    dialog.querySelector('[type=submit]').disabled = true
    try {
      if (!/\.(csv|tsv|txt)$/i.test(selected.name) || selected.size > 8000000)
        throw Error('Choose a CSV, TSV or TXT file up to 8 MB.')
      const content = new TextDecoder('utf-8', { fatal: true }).decode(await selected.arrayBuffer())
      if (id !== task) return
      if (content.length > 2000000 || content.includes('\u0000'))
        throw Error('Use plain text with up to 2 million characters.')
      data.value = content
      filename = selected.name.replace(/\.[^.]+$/, '')
      byId('filename').textContent = selected.name
    } catch (e) {
      if (id === task)
        error.textContent = e instanceof TypeError ? 'Choose a UTF-8 text file.' : e.message
    } finally {
      if (id === task) dialog.querySelector('[type=submit]').disabled = false
    }
  }
  byId('import-form').onsubmit = (e) => {
    e.preventDefault()
    try {
      const next = engine.read(data.value, byId('headers').checked)
      if (next.rows.length === next.headerRows)
        throw Error('Add a data row or clear the headers checkbox.')
      if (!sample.querySelector('[value=mine]')) sample.add(new Option('My table', 'mine'))
      sample.querySelector('[value=mine]').textContent = filename || 'My table'
      clearTransfer()
      importedText = data.value
      samples.mine = next
      sample.value = 'mine'
      render()
      dialog.close()
      if (innerWidth < 970) document.querySelector('.exporter').scrollIntoView({ block: 'center' })
    } catch (e) {
      error.textContent = e.message
    }
  }
  render()
})()
