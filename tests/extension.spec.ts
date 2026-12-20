// Requires the full Chromium build. Use a disposable profile.
import { chromium, expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'

test('unpacked MV3 worker registers the toolbar action and uses the packaged manifest', async () => {
  const dir = resolve('dist')
  const browser = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    executablePath: process.env.FULL_CHROMIUM_PATH,
    args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  try {
    const sw =
      browser.serviceWorkers()[0] || (await browser.waitForEvent('serviceworker', { timeout: 12000 }))
    const info = await sw.evaluate(() => ({
      listening: chrome.action.onClicked.hasListeners(),
      name: chrome.runtime.getManifest().name,
      grants: chrome.runtime.getManifest().permissions,
      hosts: chrome.runtime.getManifest().host_permissions,
      script: chrome.runtime.getURL('tablextract.js'),
    }))
    expect(info.listening).toBe(true)
    expect(info.name).toBe('LKNZMZD TableXtract')
    expect(info.grants).toEqual(['activeTab', 'scripting', 'storage'])
    expect(info.hosts).toBeUndefined()
    const size = await sw.evaluate(
      async (url) => (await (await fetch(url)).arrayBuffer()).byteLength,
      info.script,
    )
    expect(size).toBe(readFileSync('dist/tablextract.js').length)
  } finally {
    await browser.close()
  }
})
