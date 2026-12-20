// Capture actual store UI in a fresh Chrome for Testing profile. The fixture
// server is simulated locally and all other page requests are blocked.
import { chromium, expect } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { fixture } from './fixture.mjs'

const tmp = mkdtempSync(join(tmpdir(), 'tablextract-store-'))
const dir = join(tmp, 'package')
const output = 'store/screenshots'
const origin = 'https://reports.example.test'
const shots = ['preview', 'pick', 'custom', 'merges', 'sheets']
let ctx
try {
  mkdirSync(output, { recursive: true })
  mkdirSync(dir)
  for (const [name, data] of Object.entries(unzipSync(readFileSync('release/TableXtract-Chrome.zip')))) {
    assert.equal(basename(name), name)
    assert.deepEqual(Buffer.from(data), readFileSync('dist/' + name))
    writeFileSync(join(dir, name), data)
  }
  ctx = await chromium.launchPersistentContext(join(tmp, 'profile'), {
    executablePath: process.env.FULL_CHROMIUM_PATH,
    channel: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    colorScheme: 'light',
    args: [
      '--disable-extensions-except=' + dir,
      '--load-extension=' + dir,
      '--enable-unsafe-extension-debugging',
    ],
  })
  const worker = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker', { timeout: 15000 }))
  const id = new URL(worker.url()).hostname
  const browser = await ctx.browser().newBrowserCDPSession()
  const info = await worker.evaluate(() => chrome.runtime.getManifest())
  assert.equal(info.version, JSON.parse(readFileSync('public/manifest.json')).version)
  console.log('Chrome', ctx.browser().version(), info.name, info.version)
  const page = ctx.pages()[0]
  const session = await ctx.newCDPSession(page)
  const send = (cmd, params) => session.send(cmd, params)
  const external = []
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    const sample = u.pathname.slice(1)
    if (u.origin === origin && shots.includes(sample))
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: fixture(sample) })
    external.push(u.origin + u.pathname)
    await route.abort()
  })
  async function lookup(selector) {
    const { root } = await send('DOM.getDocument', { depth: 0 })
    const { nodeId } = await send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: 'html > div[popover=manual]',
    })
    if (!nodeId) return 0
    const { node } = await send('DOM.describeNode', { nodeId, depth: 1, pierce: true })
    const shadow = node.shadowRoots?.find((r) => r.shadowRootType === 'closed')
    if (!shadow) return 0
    const sr =
      shadow.nodeId ||
      (await send('DOM.pushNodesByBackendIdsToFrontend', { backendNodeIds: [shadow.backendNodeId] }))
        .nodeIds[0]
    return (await send('DOM.querySelector', { nodeId: sr, selector })).nodeId
  }
  async function waitFor(selector) {
    let nodeId
    await expect
      .poll(async () => !!(nodeId = await lookup(selector)), { message: selector })
      .toBeTruthy()
    return nodeId
  }
  async function click(selector) {
    const nodeId = await waitFor(selector)
    await send('DOM.scrollIntoViewIfNeeded', { nodeId })
    const {
      model: { border },
    } = await send('DOM.getBoxModel', { nodeId })
    await page.mouse.click((border[0] + border[4]) / 2, (border[1] + border[5]) / 2)
  }
  for (const [index, sample] of shots.entries()) {
    await page.goto(origin + '/' + sample)
    await page.evaluate(() => document.fonts.ready)
    const { targetInfos } = await browser.send('Target.getTargets', { filter: [{ type: 'tab' }] })
    const { targetId } = targetInfos.find((t) => t.url === page.url())
    await browser.send('Extensions.triggerAction', { id, targetId })
    await waitFor('.panel .pick')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))
    })
    // Wait for the extension's own short slide-in on the closed shadow root.
    await new Promise((resolve) => setTimeout(resolve, 240))
    if (sample === 'pick') {
      await click('.pick')
      await waitFor('.picker')
      await page.locator('table').nth(1).hover()
      await waitFor('.outline')
    } else if (sample === 'custom') {
      await click('.formats .csv')
      await click('.edit-selection')
      await click('input[aria-label="Filter rows"]')
      await page.keyboard.type('Rail')
      await click('input[aria-label="Data rows"]')
      await page.keyboard.type('1-6')
      await click('input[aria-label="Find columns"]')
      await page.keyboard.type('Cost')
      await click('.column-list input[aria-label^="Include column E"]')
      await click('input[aria-label="File name"]')
      await page.keyboard.type('rail-loads')
      await click('.customize h2')
    } else if (sample === 'merges') {
      await click('.formats .json')
      await click('[aria-label="JSON layout"]')
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await waitFor('.hint')
    } else if (sample === 'sheets') {
      await click('[aria-label="Choose worksheets"]')
      await click('.sheet-list label:nth-child(2) input')
      await click('.sheet-list label:nth-child(3) input')
      await waitFor('.sheet-list label:nth-child(3).included')
    }
    if (sample !== 'pick') await page.mouse.move(8, 8)
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    })
    const path = output + '/0' + (index + 1) + '-' + sample + '.png'
    await page.screenshot({ path, animations: 'disabled', caret: 'hide' })
    console.log(path)
  }
  assert.deepEqual(external, [])
} finally {
  await ctx?.close()
  rmSync(tmp, { force: true, recursive: true })
}
