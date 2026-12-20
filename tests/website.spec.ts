import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { strFromU8, unzipSync } from 'fflate'

// Exercise the actual Pages archive, including its CSP. No network server or account required.
const site = 'https://tablextract.test'
const files = unzipSync(readFileSync('release/TableXtract-Cloudflare.zip'))
const csp = strFromU8(files._headers).match(/Content-Security-Policy: (.+)/)![1]
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.zip': 'application/zip',
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function exported(page: Page, format: string) {
  await button(page, format).click()
  const pending = page.waitForEvent('download')
  await button(page, 'Export').click()
  const download = await pending
  expect(download.suggestedFilename()).toMatch(
    new RegExp('\\.' + (format === 'Excel' ? 'xlsx' : format.toLowerCase()) + '$'),
  )
  return readFileSync(await download.path())
}
test.beforeEach(async ({ context }) => {
  await context.route('**/*', async (route) => {
    const req = route.request()
    const { origin, pathname, search } = new URL(req.url())
    if (origin !== site || req.method() !== 'GET' || search)
      throw Error('Unexpected request during local export')
    const key = pathname.slice(1) + (pathname.endsWith('/') ? 'index.html' : '')
    const data = files[key] ?? files[key + '.html']
    await route.fulfill({
      status: data ? 200 : 404,
      body: Buffer.from(data || files['404.html']),
      contentType: types[extname(key)] || 'text/html',
      headers: { 'content-security-policy': csp, 'x-content-type-options': 'nosniff' },
    })
  })
})

test('homepage connects to the converter, full exporter and instructions', async ({ page }) => {
  for (const [label, path] of [
    ['Convert a file', '/convert/'],
    ['Open web app', '/app/'],
    ['Read the guide', '/docs/'],
  ]) {
    await page.goto(site)
    await page.getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(site + path)
    await expect(page.locator('h1')).not.toHaveText('Page not found')
  }
})

test('four formats preserve quoted values, Unicode and literal identifiers', async ({ page }) => {
  await page.goto(site + '/convert/')
  await button(page, 'Paste a table').click()
  await page.getByLabel('Table data').fill('ID,City,Note\n001,Bakı,"A, B"\n002,Warsaw,=2+2')
  await button(page, 'Preview table').click()
  await expect(page.getByText('2 rows × 3 columns')).toBeVisible()
  const sheet = strFromU8(unzipSync(await exported(page, 'Excel'))['xl/worksheets/sheet1.xml'])
  expect(sheet).toContain('>001</t>')
  expect(sheet).toContain('Bakı')
  expect(sheet).not.toContain('<f>')
  expect((await exported(page, 'CSV')).toString()).toContain('001,Bakı,"A, B"')
  expect(JSON.parse((await exported(page, 'JSON')).toString())[0]).toEqual({
    ID: '001',
    City: 'Bakı',
    Note: 'A, B',
  })
  expect((await exported(page, 'TSV')).toString()).toContain("002\tWarsaw\t'=2+2")
  await button(page, 'Remove data').click()
  await expect(page.getByRole('table', { name: 'Recent orders' })).toBeVisible()
  await expect(page.getByText('Bakı')).toHaveCount(0)
})

test('headerless file opens directly in the workspace with no table data in the URL', async ({
  page,
}) => {
  await page.goto(site + '/convert/')
  const pending = page.waitForEvent('filechooser')
  await button(page, 'Open file').click()
  await (
    await pending
  ).setFiles({
    name: 'locations.tsv',
    mimeType: 'text/tab-separated-values',
    buffer: Buffer.from('001\tBakı\n012\tWarsaw'),
  })
  await expect(page.getByLabel('Table data')).toHaveValue('001\tBakı\n012\tWarsaw')
  await page.getByLabel('First row contains headers').uncheck()
  await button(page, 'Preview table').click()
  expect(JSON.parse((await exported(page, 'JSON')).toString())).toEqual([
    ['001', 'Bakı'],
    ['012', 'Warsaw'],
  ])
  const opening = page.waitForEvent('popup')
  await button(page, 'Open in web app').click()
  const app = await opening
  await expect(app.locator('.preview')).toContainText('Bakı')
  await expect(app.locator('.preview')).toContainText('2 rows · 2 columns')
  await expect(app).toHaveURL(site + '/app/')
  await expect(app.getByRole('table', { name: 'Pasted table' }).locator('th')).toHaveCount(0)
  await app.reload()
  await expect(app.getByRole('table', { name: 'Pasted table' })).toHaveCount(0)
})

test('invalid input stays editable and long previews export complete data', async ({ page }) => {
  await page.goto(site + '/convert/')
  await button(page, 'Paste a table').click()
  const data = page.getByLabel('Table data')
  await data.fill('Name,Note\nA,"missing')
  await button(page, 'Preview table').click()
  await expect(page.getByRole('alert')).toContainText('closing quote')
  await data.fill('ID,Note\n' + Array.from({ length: 156 }, (_, i) => i + ',<b>literal</b>').join('\n'))
  await button(page, 'Preview table').click()
  await expect(page.getByText(/Showing 100/)).toBeVisible()
  await expect(page.locator('#sample-table b')).toHaveCount(0)
  const json = JSON.parse((await exported(page, 'JSON')).toString())
  expect(json).toHaveLength(156)
  expect(json.at(-1)).toEqual({ ID: '155', Note: '<b>literal</b>' })
})

test('install package, setup and visitor links resolve to the intended destinations', async ({
  page,
}) => {
  await page.goto(site + '/convert/')
  const { storeId } = JSON.parse(readFileSync('website/links.json', 'utf8'))
  if (storeId) await page.goto(site + '/docs/')
  else await button(page, 'Get extension').click()
  const link = page.getByRole('link', { name: 'Download Chrome ZIP' })
  const name =
    'TableXtract-' + JSON.parse(readFileSync('public/manifest.json', 'utf8')).version + '-Chrome.zip'
  await expect(link).toHaveAttribute('href', '/downloads/' + name)
  const pending = page.waitForEvent('download')
  await link.click()
  expect(readFileSync(await (await pending).path()).equals(readFileSync('downloads/' + name))).toBe(true)
  if (!storeId) await page.getByRole('link', { name: 'Installation and update guide' }).click()
  await expect(page.locator('#install')).toBeVisible()
  await page.getByRole('link', { name: 'Cloudflare setup' }).click()
  await expect(page.getByRole('link', { name: 'Deploy to Cloudflare' })).toHaveAttribute(
    'href',
    'https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/tree/main/website',
  )
  await expect(page.getByRole('link', { name: 'Download Pages ZIP' })).toHaveAttribute(
    'href',
    /downloads\/TableXtract-Cloudflare\.zip$/,
  )
  await page.getByRole('navigation', { name: 'Primary' }).getByText('Privacy').click()
  await expect(page.locator('h1')).toContainText('TableXtract privacy policy')
  expect((await page.goto(site + '/missing'))?.status()).toBe(404)
  await expect(page.locator('h1')).toHaveText('Page not found')
})

test('small screens keep page content within the viewport and expose the menu', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(site + '/convert/')
  await button(page, 'Menu').click()
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden()
  for (const path of ['/convert/', '/docs/', '/privacy', '/cloudflare/']) {
    await page.goto(site + path)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(
      375,
    )
  }
})
