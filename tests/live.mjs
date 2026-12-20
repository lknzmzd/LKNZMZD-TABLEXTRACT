// End-to-end test of the actual ZIP, a fresh Chrome profile, and public HTTPS pages.
// The default path uses Chrome's Extensions.triggerAction, which dispatches the real action.
// A desktop runner can alternatively supply a hardware-style toolbar click.
import { chromium, expect } from '@playwright/test'
import { unzipSync } from 'fflate'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

const cases = [
  {
    id: 'sort',
    url: 'https://the-internet.herokuapp.com/tables',
    selector: '#table2',
    headers: 1,
    index: 1,
    width: 6,
  },
  {
    id: 'mars',
    url: 'https://www.w3.org/WAI/tutorials/tables/irregular/',
    selector: 'main table',
    headers: 2,
    index: 0,
    width: 5,
  },
  {
    id: 'posters',
    url: 'https://www.w3.org/WAI/tutorials/tables/irregular/',
    selector: 'main table',
    headers: 1,
    index: 1,
    width: 5,
    keyboard: true,
  },
  {
    id: 'iana',
    url: 'https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml',
    selector: '#table-http-status-codes-1',
    headers: 1,
    index: 0,
    width: 3,
  },
  {
    id: 'wiki',
    url: 'https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population',
    selector: 'table.wikitable',
    headers: 1,
    index: 0,
    width: 6,
  },
  {
    id: 'hours',
    url: 'https://www.w3.org/WAI/tutorials/tables/two-headers/',
    selector: 'main table',
    headers: 1,
    index: 0,
    width: 6,
  },
]
const sha = (body) => createHash('sha256').update(body).digest('hex')
const output = resolve(process.env.OUT_DIR || 'test-results/live')
const dump = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n')

async function testCase(context, browserSession, extension, action, tc) {
  const base = join(output, tc.id)
  mkdirSync(base, { recursive: true })
  const page = await context.newPage()
  const client = await context.newCDPSession(page)
  const send = (method, params) => client.send(method, params)
  const host = page.locator('html > div[popover=manual]')
  const entry = { id: tc.id, url: tc.url, pass: false }
  try {
    await page.bringToFront()
    const res = await page.goto(tc.url, { waitUntil: 'domcontentloaded', timeout: 65000 })
    assert.equal(res.status(), 200)
    assert.equal(new URL(page.url()).hostname, new URL(tc.url).hostname)
    entry.httpStatus = res.status()
    const table = page.locator(tc.selector).nth(tc.id === 'posters' ? 1 : 0)
    await table.waitFor({ state: 'visible', timeout: 12000 })
    if (tc.id === 'sort') {
      // Distinguish the two tables by sorting just the second one.
      const last = table.locator('thead th').first()
      await last.click()
      await expect(table.locator('tbody tr').first().locator('td').first()).not.toHaveText('Smith')
      await expect(page.locator('#table1 tbody tr').first().locator('td').first()).toHaveText('Smith')
    }
    const capture = () =>
      table.evaluate((t) =>
        Array.from(t.rows)
          .filter((r) => r.cells.length && r.getBoundingClientRect().height > 0)
          .map((r) =>
            Array.from(r.cells, (c) => ({
              text: c.innerText,
              span: [c.rowSpan, c.colSpan],
              image: !!c.querySelector('img'),
            })),
          ),
      )
    const source = await capture()
    entry.totalSourceRows = await table.evaluate((t) => t.rows.length)
    entry.renderedRowsIncludingHeaders = source.length
    assert(source.length > tc.headers)
    if (tc.id === 'wiki') assert(source.length > 100)
    const originalURL = page.url()
    const matching = (
      await browserSession.send('Target.getTargets', { filter: [{ type: 'tab' }] })
    ).targetInfos.filter((t) => t.url === originalURL)
    assert.equal(matching.length, 1)
    const activate = async () => {
      await page.bringToFront()
      if (action) await action()
      else
        await browserSession.send('Extensions.triggerAction', {
          id: extension,
          targetId: matching[0].targetId,
        })
    }
    // Inspect the closed shadow tree with standard Chrome DOM queries. The release
    // bundle, page, isolated world and API grants are untouched. All inputs are real
    // pointer/keyboard events; in particular, no synthetic DOM clicks or calls to exporter code.
    async function find(selector) {
      const { root } = await send('DOM.getDocument', { depth: 0 })
      const { nodeId } = await send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: 'html > div[popover=manual]',
      })
      if (!nodeId) return 0
      const { node } = await send('DOM.describeNode', { nodeId, depth: 1, pierce: true })
      const sr = node.shadowRoots?.find((r) => r.shadowRootType === 'closed')
      if (!sr) return 0
      const sid =
        sr.nodeId ||
        (await send('DOM.pushNodesByBackendIdsToFrontend', { backendNodeIds: [sr.backendNodeId] }))
          .nodeIds[0]
      return (await send('DOM.querySelector', { nodeId: sid, selector })).nodeId
    }
    async function element(selector) {
      let id
      await expect
        .poll(async () => !!(id = await find(selector)), {
          message: 'Missing control ' + selector,
          timeout: 6500,
        })
        .toBeTruthy()
      return id
    }
    async function read(selector, prop = 'innerText') {
      const nodeId = await element(selector)
      const { object } = await send('DOM.resolveNode', { nodeId })
      try {
        const { result } = await send('Runtime.callFunctionOn', {
          objectId: object.objectId,
          functionDeclaration: 'function(key){return this[key]}',
          arguments: [{ value: prop }],
          returnByValue: true,
        })
        return result.value
      } finally {
        await send('Runtime.releaseObject', { objectId: object.objectId })
      }
    }
    async function click(selector) {
      const nodeId = await element(selector)
      await send('DOM.scrollIntoViewIfNeeded', { nodeId })
      const {
        model: { border },
      } = await send('DOM.getBoxModel', { nodeId })
      await page.mouse.click((border[0] + border[4]) / 2, (border[1] + border[5]) / 2)
    }
    async function open() {
      await activate()
      await expect(host).toHaveCount(1)
      await element('.panel .pick')
      await delay(240) // allow the slide-in transition to finish
    }
    await expect(host).toHaveCount(0)
    await open()
    entry.open = true
    await activate()
    await expect(host).toHaveCount(0)
    entry.close = true
    await open()
    entry.reopen = true
    entry.detected = await read('.source .light')
    if (tc.id === 'sort') {
      const chooser = 'select[aria-label="Source table"]'
      const firstName = '.preview tr:nth-child(2) td:nth-child(2) div'
      await expect.poll(() => read(firstName)).toBe('Smith')
      for (const [key, index, name] of [
        ['End', '1', source[1][0].text],
        ['Home', '0', 'Smith'],
      ]) {
        await click(chooser)
        await page.keyboard.press(key)
        await page.keyboard.press('Enter')
        await expect.poll(() => read(chooser, 'value')).toBe(index)
        await expect.poll(() => read(firstName)).toBe(name)
        if (key !== 'End') continue
        const links = JSON.parse(readFileSync('website/links.json'))
        const expectedURL = links.useHostedSite
          ? links.origin + '/'
          : 'chrome-extension://' + extension + '/website.html'
        const opened = context.waitForEvent('page', { timeout: 7500 })
        await click('button.website')
        const website = await opened
        try {
          await expect(website).toHaveURL(expectedURL)
          await expect(website.locator('#download')).toBeEnabled()
          assert.equal(await website.evaluate(() => document.referrer), '')
          await website.getByRole('button', { name: 'JSON', exact: true }).click()
          await expect(website.locator('#download')).toHaveText('Download JSON')
        } finally {
          await website.close()
          await page.bringToFront()
        }
        assert.equal(await read(chooser, 'value'), index)
        assert.equal(await read(firstName), name)
        entry.website = true
      }
      entry.dropdown = true
    }
    await click('.pick')
    await element('.picker')
    await page.keyboard.press('Escape')
    await element('.panel')
    await delay(240)
    assert.equal(await read('select[aria-label="Source table"]', 'value'), '0')
    entry.escape = true
    await click('.pick')
    await element('.picker')
    if (tc.keyboard) {
      for (let i = 0; i <= tc.index; i++) {
        await page.keyboard.press('ArrowDown')
        await element('.outline')
        await delay(120)
      }
      await page.keyboard.press('Enter')
      entry.pick = 'keyboard'
    } else {
      const cell =
        tc.id === 'sort'
          ? table.locator('tbody tr').first().locator('a').first()
          : table.locator('tr').nth(tc.headers).locator('td,th').first()
      await cell.evaluate((c) => c.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await cell.hover()
      await element('.outline')
      await cell.click()
      entry.pick = tc.id === 'sort' ? 'link' : 'mouse'
    }
    await element('.panel')
    await delay(240)
    assert.equal(page.url(), originalURL)
    assert.equal(await read('select[aria-label="Source table"]', 'value'), String(tc.index))
    entry.preview = await read('.preview .light')
    const expected = source.length - tc.headers + ' rows · ' + tc.width + ' columns'
    console.log(tc.id, entry.detected, 'preview', entry.preview, 'expected', expected)
    const downloads = {}
    async function save(label, ext, key = ext) {
      if (key === ext) await click('.formats .' + ext)
      const button = 'footer .primary'
      await expect.poll(() => read(button)).toBe('Download ' + label)
      const [file] = await Promise.all([
        page.waitForEvent('download', { timeout: 15000 }),
        click(button),
      ])
      const name = file.suggestedFilename()
      assert(name.endsWith('.' + ext) && name.length > ext.length + 1 && basename(name) === name)
      const filePath = join(base, (key === ext ? 'export' : key) + '.' + ext)
      await file.saveAs(filePath)
      assert.equal(await file.failure(), null)
      const data = readFileSync(filePath)
      assert(data.length > 0)
      downloads[key] = { name, size: data.length, sha256: sha(data) }
    }
    entry.files = downloads
    const additional =
      tc.id === 'sort'
        ? await page
            .locator('#table1')
            .evaluate((t) => Array.from(t.rows, (r) => Array.from(r.cells, (c) => c.innerText)))
        : undefined
    dump(join(base, 'source.json'), {
      source,
      headers: tc.headers,
      width: tc.width,
      additional,
      id: tc.id,
    })
    for (const [label, ext] of [
      ['Excel', 'xlsx'],
      ['CSV', 'csv'],
      ['JSON', 'json'],
      ['TSV', 'tsv'],
    ])
      await save(label, ext)
    if (tc.id === 'mars' || tc.id === 'posters') {
      await click('.formats .json')
      await click('select[aria-label="JSON layout"]')
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await expect.poll(() => read('select[aria-label="JSON layout"]', 'value')).toBe('grid')
      await save('JSON', 'json', 'grid')
    }
    if (tc.id === 'mars') {
      await click('.formats .csv')
      await click('select[aria-label="CSV delimiter"]')
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await expect.poll(() => read('select[aria-label="CSV delimiter"]', 'value')).toBe(';')
      await save('CSV', 'csv', 'semicolon')
    }
    if (tc.id === 'sort') {
      await click('.formats .xlsx')
      await click('[aria-label="Choose worksheets"]')
      await click('.sheet-list input:not(:disabled)')
      await save('2 sheets', 'xlsx', 'multi')
      await click('footer .secondary')
    }
    await click('header [aria-label="Rescan page"]')
    if (tc.id === 'sort') await expect.poll(() => read('footer .primary')).toBe('Download Excel')
    await expect.poll(() => read('.preview .light')).toBe(entry.preview)
    assert.equal(await read('select[aria-label="Source table"]', 'value'), String(tc.index))
    if (tc.id === 'sort') {
      await click('.formats .csv')
      await click('[aria-label="Customize export"]')
      await click('input[aria-label="Filter rows"]')
      await page.keyboard.type(source[1][0].text.toLowerCase())
      await click('.column-list > div:nth-child(3) input')
      await click('input[aria-label="File name"]')
      await page.keyboard.type('selected rows.csv')
      await click('footer .primary')
      await expect.poll(() => read('.preview .light')).toBe('1 row · 5 columns')
      await save('CSV', 'csv', 'selection')
      assert.equal(downloads.selection.name, 'selected-rows.csv')
    }
    if (tc.id === 'mars') {
      // Keep just the second data row while preserving both merged heading levels.
      await click('[aria-label="Customize export"]')
      await click('input[aria-label="Header rows"]')
      await page.keyboard.type('2')
      await click('input[aria-label="Data rows"]')
      await page.keyboard.type('2')
      await click('.distinct input')
      await click('footer .primary')
      await expect.poll(() => read('.preview .light')).toBe('1 row · 5 columns')
      await expect.poll(() => read('.preview td.index')).toBe('2')
      await save('CSV', 'csv', 'range')
    }
    await activate()
    await expect(host).toHaveCount(0)
    assert.deepEqual(await capture(), source)
    assert.equal(page.url(), originalURL)
    entry.unchanged = true
    const verify = execFileSync(process.env.PYTHON || 'python3', ['tests/verify-live.py', base], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    entry.checked = JSON.parse(verify)
    assert.equal(entry.preview, expected)
    entry.pass = true
    console.log('PASS', tc.id, entry.checked)
  } catch (e) {
    entry.error = (e.stderr?.toString() || e.stack || String(e)).slice(-1600)
    console.log('FAIL', tc.id, entry.error)
  } finally {
    await page.close()
    dump(join(base, 'result.json'), entry)
  }
  return entry
}

export async function runLive({ nativeAction } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), 'tablextract-'))
  const dir = resolve(process.env.TEST_PACKAGE || join(tmp, 'extension'))
  const profile = join(tmp, 'profile')
  const zip = readFileSync('release/TableXtract-Chrome.zip')
  const info = {
    packageSHA256: sha(zip),
    driver: nativeAction ? 'Pinned icon, XTest on dedicated Xvfb' : 'Chrome Extensions.triggerAction',
    cases: [],
  }
  let context
  try {
    mkdirSync(output, { recursive: true })
    const files = unzipSync(zip)
    if (!process.env.TEST_PACKAGE) mkdirSync(dir)
    for (const [name, data] of Object.entries(files)) {
      assert.equal(basename(name), name)
      if (!process.env.TEST_PACKAGE) writeFileSync(join(dir, name), data)
      assert.equal(sha(readFileSync(join(dir, name))), sha(data))
    }
    const pinned = sha(process.platform === 'win32' ? Buffer.from(dir, 'utf16le') : dir)
      .slice(0, 32)
      .replace(/./g, (n) => 'abcdefghijklmnop'[parseInt(n, 16)])
    mkdirSync(join(profile, 'Default'), { recursive: true })
    dump(join(profile, 'Default', 'Preferences'), { extensions: { pinned_extensions: [pinned] } })
    context = await chromium.launchPersistentContext(profile, {
      executablePath: process.env.FULL_CHROMIUM_PATH,
      channel: 'chromium',
      headless: !nativeAction && !process.env.HEADED,
      proxy: process.env.TEST_PROXY ? { server: process.env.TEST_PROXY } : undefined,
      acceptDownloads: true,
      viewport: { width: 1366, height: 900 },
      args: [
        '--disable-extensions-except=' + dir,
        '--load-extension=' + dir,
        '--enable-unsafe-extension-debugging',
        '--window-size=1440,1000',
      ],
    })
    const worker =
      context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker', { timeout: 12000 }))
    const id = new URL(worker.url()).hostname
    const browserSession = await context.browser().newBrowserCDPSession()
    const ext = (await browserSession.send('Extensions.getExtensions')).extensions.find(
      (e) => e.id === id,
    )
    assert(ext?.enabled && ext.path === dir && ext.name === 'LKNZMZD TableXtract')
    info.version = ext.version
    info.chrome = context.browser().version()
    info.os = process.platform
    info.pinned = await worker.evaluate(async () => (await chrome.action.getUserSettings()).isOnToolbar)
    if (nativeAction) assert(info.pinned)
    assert(await worker.evaluate(() => chrome.action.onClicked.hasListeners()))
    console.log(info)
    const which = process.argv.slice(2)
    for (const tc of cases) {
      if (which.length && !which.includes(tc.id)) continue
      info.cases.push(await testCase(context, browserSession, id, nativeAction, tc))
      dump(join(output, 'results.json'), info)
    }
    assert(info.cases.length > 0)
    if (info.cases.some((c) => !c.pass)) process.exitCode = 1
  } finally {
    await context?.close()
    rmSync(tmp, { recursive: true, force: true })
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await runLive()
