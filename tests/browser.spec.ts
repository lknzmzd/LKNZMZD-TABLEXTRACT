import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { join, resolve } from 'node:path'
import { mkdirSync, readFileSync } from 'node:fs'
import { strFromU8, unzipSync } from 'fflate'
const demo = pathToFileURL(resolve('TableXtract-Demo.html')).href
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, format: string) {
  await button(page, format).click()
  const pending = page.waitForEvent('download')
  await button(page, 'Download ' + format).click()
  const file = await pending
  if (process.env.EXPORT_TEST_DIR) {
    mkdirSync(process.env.EXPORT_TEST_DIR, { recursive: true })
    await file.saveAs(join(process.env.EXPORT_TEST_DIR, file.suggestedFilename()))
  }
  return readFileSync(await file.path())
}

test('demo stays offline, selects two tables and downloads all formats', async ({ page }) => {
  const external: string[] = []
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) external.push(req.url())
  })
  await page.goto(demo)
  await expect(page.getByText('2 tables detected')).toBeVisible()
  await expect(page.locator('.preview')).toContainText('6 rows · 5 columns')
  const inventory = await download(page, 'Excel')
  expect(strFromU8(unzipSync(inventory)['xl/worksheets/sheet1.xml'])).toContain('>001</t>')
  await button(page, 'Pick on page').click()
  await page.getByRole('table', { name: 'Shipments by hub' }).getByText('Berlin').click()
  await expect(page.locator('.preview')).toContainText('3 rows · 5 columns')
  await expect(page.locator('.preview th[colspan="2"]')).toHaveCount(2)
  const book = await download(page, 'Excel')
  const sheet = strFromU8(unzipSync(book)['xl/worksheets/sheet1.xml'])
  expect(sheet).toContain('mergeCell ref="A1:A2"')
  expect(sheet).toContain('mergeCell ref="D1:E1"')
  const csv = (await download(page, 'CSV')).toString('utf8')
  expect(csv).toContain('Hub,Inbound,Inbound,Outbound,Outbound\r\nHub,Orders,Pallets,Orders,Pallets')
  expect(csv).toContain('Zürich,26,74,32,86')
  const records = JSON.parse((await download(page, 'JSON')).toString('utf8'))
  expect(records[1]['Inbound / Orders']).toBe('38')
  await page.getByLabel('JSON layout').selectOption('grid')
  const grid = JSON.parse((await download(page, 'JSON')).toString('utf8'))
  expect(grid.merges).toEqual(['A1:A2', 'B1:C1', 'D1:E1'])
  await page.getByRole('switch', { name: 'Include headers' }).click()
  const tsv = (await download(page, 'TSV')).toString('utf8')
  expect(tsv).toContain('Berlin\t42\t116\t35\t98')
  expect(tsv).not.toContain('Hub')
  expect(external).toEqual([])
})

test('paste, toggle cleanup, preview and protect spreadsheet-like input', async ({ page }) => {
  await page.goto(demo)
  await button(page, 'Paste data').click()
  await page
    .getByLabel('Pasted data')
    .fill('ID,Details,Age\n007,"A, B",3\n,,\n008,"line one\nline two",4\n009,=1+1,5')
  await button(page, 'Use table').click()
  await expect(page.locator('.preview')).toContainText('4 rows · 3 columns')
  const raw = await download(page, 'Excel')
  expect(strFromU8(unzipSync(raw)['xl/worksheets/sheet1.xml'])).toContain('line one\nline two')
  await page.getByRole('switch', { name: 'Clean whitespace' }).click()
  await page.getByRole('switch', { name: 'Remove empty rows' }).click()
  await expect(page.locator('.preview')).toContainText('3 rows · 3 columns')
  const csv = (await download(page, 'CSV')).toString('utf8')
  expect(csv).toContain('007,"A, B",3\r\n008,line one line two,4')
  expect(csv).toContain("009,'=1+1,5")
  await button(page, 'Expand preview').click()
  await expect(page.locator('.wide')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.wide')).toHaveCount(0)
  await button(page, 'Remove').click()
  await expect(page.getByText('2 tables detected')).toBeVisible()
})
test('presets keep settings only, keyboard picker works, copying TSV uses displayed values', async ({
  page,
}) => {
  await page.goto(demo)
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read'])
  await button(page, 'CSV').click()
  await button(page, 'Presets').click()
  await page.getByLabel('Preset name').fill('Shipments')
  await button(page, 'Save').click()
  await expect(page.getByText('Preset saved')).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Forklift')
  await page.reload()
  await button(page, 'Presets').click()
  await button(page, 'Shipments').click()
  await expect(button(page, 'Download CSV')).toBeVisible()
  await button(page, 'Pick on page').click()
  await expect(page.locator('.picker')).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('.preview')).toContainText('3 rows')
  await button(page, 'Copy TSV').click()
  await expect(page.getByText('TSV copied to clipboard')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Berlin\t42')
  await button(page, 'Close TableXtract').click()
  await expect(page.locator('.panel')).toHaveCount(0)
  await button(page, 'Open TableXtract').click()
  await expect(page.locator('.panel')).toHaveCount(1)
})
test('small screens and a long table with preview pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto(demo)
  await button(page, 'Paste data').click()
  await page
    .getByLabel('Pasted data')
    .fill('No\tItem\n' + Array.from({ length: 123 }, (_, i) => i + '\tItem ' + i).join('\n'))
  await button(page, 'Use table').click()
  await expect(page.locator('.preview')).toContainText('123 rows')
  await button(page, 'Next rows').click()
  await expect(page.locator('.preview')).toContainText('Item 122')
  const bounds = await button(page, 'Download Excel').boundingBox()
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390)
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(700)
  const records = JSON.parse((await download(page, 'JSON')).toString('utf8'))
  expect(records.length).toBe(123)
  expect(records[122].Item).toBe('Item 122')
})

test('production bundle runs on a separate fixture with native and ARIA tables', async ({ page }) => {
  // Test instrumentation on our fixture exposes the production closed root to Playwright.
  await page.setContent(`<style>button,table{color:orange!important;font-size:30px!important}</style>
    <table style="display:none"><tr><td>hidden</td></tr></table>
    <table aria-label="Stock">
      <tr><th>SKU</th><th>Note</th></tr>
      <tr><td rowspan="0">0021</td><td>First<input value="secret"></td></tr>
      <tr hidden><td>skip</td></tr><tr><td>Second</td></tr>
    </table>
    <div role="grid" aria-label="Grid" aria-rowcount="100">
      <div role="row"><span role="columnheader">Key</span><span role="columnheader" aria-colindex="3">Label</span></div>
      <div role="row"><span role="gridcell">A</span><span role="gridcell" aria-colindex="3">São Paulo</span></div>
    </div>`)
  await page.evaluate(() => {
    const attach = Element.prototype.attachShadow
    Element.prototype.attachShadow = function () {
      return attach.call(this, { mode: 'open' })
    }
    Object.defineProperty(window, 'chrome', {
      value: { storage: { local: { get: async () => ({}), set: async () => {} } } },
    })
  })
  const launch = () => page.addScriptTag({ path: 'dist/tablextract.js' })
  await launch()
  await expect(page.getByText('2 tables detected')).toBeVisible()
  const csv = (await download(page, 'CSV')).toString('utf8')
  expect(csv).toContain('0021,First\r\n0021,Second')
  expect(csv).not.toMatch(/secret|skip/)
  await page.getByLabel('Source table').selectOption('1')
  await expect(page.locator('.warn')).toContainText('incomplete')
  const tsv = (await download(page, 'TSV')).toString('utf8')
  expect(tsv).toContain('A\t\tSão Paulo')
  await launch()
  await expect(page.locator('.panel')).toHaveCount(0)
  await page.locator('table,[role=grid]').evaluateAll((nodes) => nodes.forEach((n) => n.remove()))
  await launch()
  await expect(page.getByText('No visible tables')).toBeVisible()
  await page.evaluate(() => {
    const t = document.createElement('table')
    t.insertRow().insertCell().textContent = 'new'
    document.body.append(t)
  })
  await page.locator('header').getByRole('button', { name: 'Rescan page' }).click()
  await expect(page.locator('.preview')).toContainText('new')
})

test('the shipped closed panel can download and dismiss without changing the source', async ({
  page,
}) => {
  await page.setContent('<table aria-label="Sample"><tr><th>SKU</th></tr><tr><td>0004</td></tr></table>')
  await page.evaluate(() => {
    const attach = Element.prototype.attachShadow
    Element.prototype.attachShadow = function (settings) {
      const root = attach.call(this, settings)
      // Only our local test fixture retains this reference for verification.
      Object.defineProperty(window, 'testRoot', { value: root })
      return root
    }
    Object.defineProperty(window, 'chrome', {
      value: { storage: { local: { get: async () => ({}), set: async () => {} } } },
    })
  })
  await page.addScriptTag({ path: 'dist/tablextract.js' })
  await page.waitForFunction(() => Reflect.get(window, 'testRoot')?.querySelector('footer .primary'))
  expect(await page.evaluate(() => Reflect.get(window, 'testRoot').mode)).toBe('closed')
  const download = page.waitForEvent('download')
  await page.evaluate(() => Reflect.get(window, 'testRoot').querySelector('footer .primary').click())
  expect((await download).suggestedFilename()).toBe('Sample.xlsx')
  await page.keyboard.press('Escape')
  await expect(page.locator('[popover]')).toHaveCount(0)
  expect(await page.locator('td').innerText()).toBe('0004')
})

test('one Excel workbook holds the selected tables on different sheets', async ({ page }) => {
  await page.goto(demo)
  await button(page, 'Choose worksheets').click()
  await expect(page.getByRole('checkbox', { name: 'Include Equipment inventory' })).toBeDisabled()
  await page.getByRole('checkbox', { name: 'Include Shipments by hub' }).check()
  await expect(page.getByText('2 sheets selected')).toBeVisible()
  await button(page, 'Preview').click()
  await expect(page.locator('.preview')).toContainText('6 rows')
  const pending = page.waitForEvent('download')
  await button(page, 'Download 2 sheets').click()
  const file = await pending
  if (process.env.EXPORT_TEST_DIR) {
    mkdirSync(process.env.EXPORT_TEST_DIR, { recursive: true })
    await file.saveAs(join(process.env.EXPORT_TEST_DIR, 'multi.xlsx'))
  }
  const contents = unzipSync(readFileSync(await file.path()))
  expect(strFromU8(contents['xl/workbook.xml'])).toContain('name="Shipments by hub"')
  expect(strFromU8(contents['xl/worksheets/sheet1.xml'])).toContain('Forklift')
  expect(strFromU8(contents['xl/worksheets/sheet2.xml'])).toContain('ref="B1:C1"')
  await page.getByLabel('Source table').selectOption('1')
  await expect(button(page, 'Download Excel')).toBeVisible()
  await button(page, 'Rescan page').click()
  await expect(page.getByText('2 tables detected').first()).toBeVisible()
  await expect(page.locator('.source option')).toHaveCount(2)
})

test('localized CSV keeps decimal commas, text with separators, and identifiers', async ({ page }) => {
  await page.goto(demo)
  await button(page, 'Paste data').click()
  await page.getByLabel('Pasted data').fill('ID;Produkt;Preis\n001;"Schrauben; Set";19,95\n002;Çay;2,40')
  await button(page, 'Use table').click()
  await expect(page.locator('.preview')).toContainText('2 rows · 3 columns')
  await button(page, 'CSV').click()
  await page.getByLabel('CSV delimiter').selectOption(';')
  const bytes = await download(page, 'CSV')
  expect(bytes.toString('utf8')).toBe(
    '\ufeffID;Produkt;Preis\r\n001;"Schrauben; Set";19,95\r\n002;Çay;2,40\r\n',
  )
})

test('open component roots are selectable, closed roots and the preview are excluded', async ({
  page,
}) => {
  await page.goto(demo)
  await page.evaluate(() => {
    const component = document.createElement('section')
    document.body.prepend(component)
    const outer = component.attachShadow({ mode: 'open' })
    const inner = document.createElement('article')
    outer.append(inner)
    inner.attachShadow({ mode: 'open' }).innerHTML =
      '<h3 id="title">Component data</h3><table aria-labelledby="title"><tr><th>SKU</th><th>Value</th><th>Label</th></tr><tr><td>0004</td><td style="visibility:hidden">hidden text</td><td>Şəki</td></tr><tr><td>0005</td><td><span contenteditable>private draft</span></td><td>Paris</td></tr></table>'
    const privateNode = document.createElement('article')
    outer.append(privateNode)
    privateNode.attachShadow({ mode: 'closed' }).innerHTML =
      '<table><tr><td>Do not read</td></tr></table>'
  })
  await button(page, 'Rescan page').click()
  await expect(page.locator('.source option')).toHaveCount(3)
  await button(page, 'Pick on page').click()
  await page.getByText('Şəki', { exact: true }).click()
  await expect(page.getByLabel('Source table')).toHaveValue('2')
  await expect(page.locator('.source option').last()).toHaveText('Component data')
  const csv = (await download(page, 'CSV')).toString('utf8')
  expect(csv).toBe('\ufeffSKU,Value,Label\r\n0004,,Şəki\r\n0005,,Paris\r\n')
})
test('ARIA spans stop at row group boundaries and interior column gaps are flagged', async ({
  page,
}) => {
  await page.goto(demo)
  await page.evaluate(() => {
    const node = document.createElement('div')
    node.setAttribute('role', 'grid')
    node.setAttribute('aria-label', 'Regional stock')
    node.innerHTML =
      '<div role="rowgroup"><div role="row"><span role="gridcell" aria-rowspan="0">North</span><span role="gridcell" aria-colindex="3">5</span></div><div role="row"><span role="gridcell" aria-colindex="3">8</span></div></div><div role="rowgroup"><div role="row"><span role="gridcell">South</span><span role="gridcell">S</span><span role="gridcell">9</span></div></div>'
    document.body.prepend(node)
  })
  await button(page, 'Rescan page').click()
  await page.getByLabel('Source table').selectOption({ label: 'Regional stock' })
  await expect(page.locator('.warn')).toContainText('incomplete')
  await button(page, 'JSON').click()
  await page.getByLabel('JSON layout').selectOption('grid')
  const json = JSON.parse((await download(page, 'JSON')).toString('utf8'))
  expect(json.merges).toEqual(['A1:A2'])
  expect(json.rows).toEqual([
    ['North', '', '5'],
    [null, '', '8'],
    ['South', 'S', '9'],
  ])
})

test('a blank corner can precede column groups without swallowing data rows', async ({ page }) => {
  await page.setContent(`
    <table aria-label="Two levels">
      <tr><td rowspan="2">&nbsp;</td><th scope="colgroup" colspan="2">East</th><th scope="colgroup" colspan="2">West</th></tr>
      <tr><th scope="col">In</th><th scope="col">Out</th><th scope="col">In</th><th scope="col">Out</th></tr>
      <tr><th scope="row">A</th><td>12</td><td>9</td><td>8</td><td>6</td></tr>
    </table>
    <table aria-label="Single level">
      <tr><td></td><th scope="col">Day</th></tr>
      <tr><th scope="row">AM</th><td>Open</td></tr>
    </table>
    <table aria-label="First cell contains data">
      <tr><td>R1</td><th>Label</th></tr><tr><td>R2</td><td>More</td></tr>
    </table>
    <table aria-label="Row headings">
      <tr><td></td><th scope="row">Alpha</th></tr><tr><td></td><th scope="row">Beta</th></tr>
    </table>
    <table aria-label="Only data"><tr><td></td></tr><tr><td>B</td></tr></table>
  `)
  await page.evaluate(() => {
    const attach = Element.prototype.attachShadow
    Element.prototype.attachShadow = function () {
      return attach.call(this, { mode: 'open' })
    }
  })
  await page.addScriptTag({ path: 'dist/tablextract.js' })
  await expect(page.locator('.preview')).toContainText('1 row · 5 columns')
  const rows = JSON.parse((await download(page, 'JSON')).toString('utf8'))
  expect(rows).toEqual([
    { 'Column 1': 'A', 'East / In': '12', 'East / Out': '9', 'West / In': '8', 'West / Out': '6' },
  ])
  await page.getByLabel('Source table').selectOption('1')
  await expect(page.locator('.preview')).toContainText('1 row · 2 columns')
  await page.getByRole('switch', { name: 'Include headers' }).click()
  expect((await download(page, 'CSV')).toString('utf8')).toBe('\ufeffAM,Open\r\n')
  for (const index of ['2', '3', '4']) {
    await page.getByLabel('Source table').selectOption(index)
    await expect(page.locator('.preview')).toContainText('2 rows')
    await expect(page.getByRole('switch', { name: 'Use first row as header' })).toBeVisible()
  }
})

test('custom export matches the preview, clipboard and four downloads', async ({ page }) => {
  await page.goto(demo)
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read'])
  await button(page, 'Customize export').click()
  await page.getByLabel('Filter rows').fill('AGV-')
  await page.getByRole('checkbox', { name: 'Include column C Zone' }).uncheck()
  await page.getByRole('checkbox', { name: 'Include column E Status' }).uncheck()
  await page.getByLabel('File name', { exact: true }).fill('Daily stock.csv')
  await expect(page.getByRole('status')).toContainText('2 data rows · 3 columns')
  await button(page, 'Apply changes').click()
  await expect(page.locator('.preview')).toContainText('2 rows · 3 columns')
  await expect(page.locator('.preview table')).not.toContainText('Status')
  await button(page, 'Copy TSV').click()
  await expect(page.getByText('TSV copied to clipboard')).toBeVisible()
  expect((await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r', '')).toEqual(
    'ID\tEquipment\tUnits\n004\tAGV-01\t8\n006\tAGV-02\t4',
  )
  const files: string[] = []
  page.on('download', (file) => files.push(file.suggestedFilename()))
  const csv = (await download(page, 'CSV')).toString('utf8')
  expect(csv).toBe('\ufeffID,Equipment,Units\r\n004,AGV-01,8\r\n006,AGV-02,4\r\n')
  expect((await download(page, 'TSV')).toString('utf8')).toBe(csv.replaceAll(',', '\t'))
  expect(JSON.parse((await download(page, 'JSON')).toString('utf8'))).toEqual([
    { ID: '004', Equipment: 'AGV-01', Units: '8' },
    { ID: '006', Equipment: 'AGV-02', Units: '4' },
  ])
  const book = unzipSync(await download(page, 'Excel'))
  const xml = strFromU8(book['xl/worksheets/sheet1.xml'])
  expect(xml).toContain('ref="A1:C3"')
  expect(xml).toContain('>006</t>')
  expect(xml).not.toMatch(/Zone|Status|Conveyor|Forklift/)
  expect(files).toEqual(['Daily-stock.csv', 'Daily-stock.tsv', 'Daily-stock.json', 'Daily-stock.xlsx'])
  await button(page, 'Presets').click()
  await page.getByLabel('Preset name').fill('Favorite')
  await button(page, 'Save').click()
  await expect(page.getByText('Preset saved')).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(
    /Daily stock|AGV-|excluded|filename/,
  )
})

test('customization supports undo, no matches, mobile and source changes', async ({ page }) => {
  await page.goto(demo)
  await page.setViewportSize({ width: 360, height: 660 })
  await button(page, 'Customize export').click()
  await page.getByLabel('Filter rows').fill('Offline')
  await button(page, 'Keep only column B').click()
  await expect(button(page, 'Apply changes')).toBeDisabled()
  await expect(page.getByRole('status')).toContainText('No matching rows')
  await expect(page.getByLabel('Include column B Equipment')).toBeDisabled()
  await button(page, 'Select all').click()
  await button(page, 'Apply changes').click()
  await expect(page.locator('.preview')).toContainText('1 row · 5 columns')
  await button(page, 'Customize export').click()
  await button(page, 'Reset').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.preview')).toContainText('1 row · 5 columns')
  await button(page, 'Pick on page').click()
  await expect(page.locator('.picker')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.preview')).toContainText('1 row · 5 columns')
  await page.getByLabel('Source table').selectOption('1')
  await expect(page.locator('.preview')).toContainText('3 rows · 5 columns')
  await expect(page.locator('.active-summary')).toHaveCount(0)
  expect(
    await page.locator('.panel').evaluate((p) => p.scrollWidth - p.clientWidth),
  ).toBeLessThanOrEqual(1)
})

test('multi-sheet exports apply custom selection only to the first sheet', async ({ page }) => {
  await page.goto(demo)
  await button(page, 'Customize export').click()
  await button(page, 'Keep only column B').click()
  await page.getByLabel('Filter rows').fill('lift')
  await button(page, 'Apply changes').click()
  await button(page, 'Choose worksheets').click()
  await page.getByRole('checkbox', { name: 'Include Shipments by hub' }).check()
  await button(page, 'Preview').click()
  await button(page, 'Pick on page').click()
  await expect(page.locator('.picker')).toBeVisible()
  await page.keyboard.press('Escape')
  const file = page.waitForEvent('download')
  await button(page, 'Download 2 sheets').click()
  const book = unzipSync(readFileSync(await (await file).path()))
  expect(strFromU8(book['xl/worksheets/sheet1.xml'])).toContain('ref="A1:A2"')
  expect(strFromU8(book['xl/worksheets/sheet2.xml'])).toContain('ref="A1:E5"')
  await button(page, 'Reset').click()
  await expect(page.locator('.preview')).toContainText('6 rows · 5 columns')
})

test('range and duplicate controls keep the preview, copy and all four exports aligned', async ({
  page,
}) => {
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read'])
  await page.goto(demo)
  await button(page, 'Paste data').click()
  await page
    .getByLabel('Pasted data')
    .fill(
      'ID,City,Units,Zone,Note\n001,Baku,1,A,old\n002,Şəki,2,A,first\n003,Şəki,2,A,second\n004,Baku,1,A,omit\n005,Zürich,3,B,third',
    )
  await button(page, 'Use table').click()
  await button(page, 'Customize export').click()
  await page.getByLabel('Data rows', { exact: true }).fill('5, 2–3, 3')
  await page.getByLabel('Find columns').fill('Note')
  await expect(page.locator('.column-list label')).toHaveCount(1)
  await page.getByLabel('Include column E Note').uncheck()
  await page.getByLabel('Find columns').fill('ID')
  await page.getByLabel('Include column A ID').uncheck()
  await page.getByLabel('Remove duplicate rows').check()
  await page.getByLabel('File name', { exact: true }).fill('Regional summary')
  await expect(page.locator('.customize [role=status]')).toHaveText(
    '2 data rows · 3 columns · 1 duplicate removed',
  )
  await button(page, 'Apply changes').click()
  await expect(page.locator('.preview td.index')).toHaveText(['2', '5'])
  await expect(page.locator('.preview')).toContainText('2 rows · 3 columns')
  await button(page, 'Copy TSV').click()
  await expect(page.getByText('TSV copied to clipboard')).toBeVisible()
  const csv = 'City,Units,Zone\r\nŞəki,2,A\r\nZürich,3,B'
  expect((await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r', '')).toBe(
    csv.replaceAll(',', '\t').replaceAll('\r', ''),
  )
  expect((await download(page, 'CSV')).toString('utf8')).toBe('\ufeff' + csv + '\r\n')
  expect((await download(page, 'TSV')).toString('utf8')).toBe(
    '\ufeff' + csv.replaceAll(',', '\t') + '\r\n',
  )
  expect(JSON.parse((await download(page, 'JSON')).toString())).toEqual([
    { City: 'Şəki', Units: '2', Zone: 'A' },
    { City: 'Zürich', Units: '3', Zone: 'B' },
  ])
  const sheet = strFromU8(unzipSync(await download(page, 'Excel'))['xl/worksheets/sheet1.xml'])
  expect(sheet).toContain('ref="A1:C3"')
  expect(sheet).toContain('Şəki')
  expect(sheet).not.toMatch(/Baku|first|third|Note|ID</)
  await button(page, 'Presets').click()
  await page.getByLabel('Preset name').fill('Report')
  await button(page, 'Save').click()
  await expect(page.getByText('Preset saved')).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(
    /Regional summary|range|unique|Zürich|Şəki|headerCount/,
  )
})

test('custom headings, invalid range, undo and source changes', async ({ page }) => {
  await page.goto(demo)
  await page.setViewportSize({ width: 360, height: 640 })
  await button(page, 'Customize export').click()
  const depth = page.getByLabel('Header rows', { exact: true })
  const range = page.getByLabel('Data rows', { exact: true })
  await depth.fill('999')
  await expect(button(page, 'Apply changes')).toBeDisabled()
  await expect(page.locator('.customize [role=status]')).toContainText('Header rows')
  await depth.fill('0')
  await range.fill('5-2')
  await expect(button(page, 'Apply changes')).toBeDisabled()
  await range.fill('1, 3, 7')
  await expect(button(page, 'Apply changes')).toBeEnabled()
  expect(
    await page.locator('.customize').evaluate((p) => p.scrollWidth - p.clientWidth),
  ).toBeLessThanOrEqual(1)
  await button(page, 'Apply changes').click()
  const rows = JSON.parse((await download(page, 'JSON')).toString())
  expect(rows.map((r: string[]) => r[0])).toEqual(['ID', '002', '006'])
  await button(page, 'Customize export').click()
  await range.fill('2')
  await button(page, 'Cancel').click()
  await expect(page.locator('.preview')).toContainText('3 rows · 5 columns')
  await page.getByLabel('Source table').selectOption('1')
  await expect(page.locator('.active-summary')).toHaveCount(0)
  await expect(page.locator('.preview th[colspan="2"]')).toHaveCount(2)
})

test('two unmarked heading rows become a structured data export', async ({ page }) => {
  await page.goto(demo)
  await button(page, 'Paste data').click()
  await page.getByLabel('Pasted data').fill('ID,Inventory,Inventory\nID,In,Out\n007,3,7\n008,9,10')
  await page.getByLabel('First row contains headers').uncheck()
  await button(page, 'Use table').click()
  await button(page, 'Customize export').click()
  await page.getByLabel('Header rows', { exact: true }).fill('2')
  await page.getByLabel('Data rows', { exact: true }).fill('2')
  await page.getByLabel('File name', { exact: true }).fill('Two levels')
  await button(page, 'Apply changes').click()
  await expect(page.locator('.preview')).toContainText('1 row · 3 columns')
  expect(JSON.parse((await download(page, 'JSON')).toString())).toEqual([
    { ID: '008', 'Inventory / In': '9', 'Inventory / Out': '10' },
  ])
  const xml = strFromU8(unzipSync(await download(page, 'Excel'))['xl/worksheets/sheet1.xml'])
  expect(xml).toContain('topLeftCell="A3"')
  expect(xml).toContain('>008</t>')
  await page.getByRole('switch', { name: 'Include headers' }).click()
  expect((await download(page, 'CSV')).toString()).toBe('\ufeff008,9,10\r\n')
})

test('large previews repeat headings and clip row spans without repeating exported rows', async ({
  page,
}) => {
  await page.goto(demo)
  await page.evaluate(() => {
    const table = document.createElement('table')
    table.setAttribute('aria-label', 'Long grouped table')
    table.innerHTML =
      '<thead><tr><th>Depot</th><th>Order</th></tr></thead><tbody>' +
      Array.from(
        { length: 120 },
        (_, i) =>
          '<tr>' + (i ? '' : '<td rowspan="120">Depot A</td>') + '<td>Order ' + (i + 1) + '</td></tr>',
      ).join('') +
      '</tbody>'
    document.body.prepend(table)
  })
  await button(page, 'Rescan page').click()
  await page.getByLabel('Source table').selectOption({ label: 'Long grouped table' })
  await button(page, 'Next rows').click()
  await expect(page.locator('.preview th').last()).toHaveText('Order')
  await expect(page.locator('.preview td[rowspan] div').first()).toHaveText('Depot A')
  await expect(page.locator('.preview td.index').first()).toHaveText('100')
  await expect(page.locator('.preview')).toContainText('Order 120')
  const rows = JSON.parse((await download(page, 'JSON')).toString())
  expect(rows).toHaveLength(120)
  expect(rows[99]).toEqual({ Depot: 'Depot A', Order: 'Order 100' })
  await button(page, 'Previous rows').click()
  await expect(page.locator('.preview td.index').first()).toHaveText('1')
})
