import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { createServer, type Server } from 'node:http'
import { strFromU8, unzipSync } from 'fflate'
import { createHash } from 'node:crypto'

let origin = process.env.SITE_TEST_ORIGIN || ''
let server: Server | undefined
const version = JSON.parse(readFileSync('public/manifest.json', 'utf8')).version
const { storeId } = JSON.parse(readFileSync('website/links.json', 'utf8'))
const name = 'TableXtract-' + version + '-Chrome.zip'
const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex')

// Serve only entries from the deployment archive in CI. Use SITE_TEST_ORIGIN
// to run the same checks against a real Pages preview with its own headers.
test.beforeAll(async () => {
  if (origin) return
  const files = unzipSync(readFileSync('release/TableXtract-' + version + '-Cloudflare.zip'))
  const headers = Object.fromEntries(
    strFromU8(files['_headers'])
      .split('\n\n')[0]
      .split('\n')
      .slice(1)
      .map((line) => line.trim().split(': ')),
  )
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml',
    '.zip': 'application/zip',
  }
  server = createServer((req, res) => {
    const path = new URL(req.url!, 'http://localhost').pathname.slice(1) || 'index.html'
    const key = extname(path) ? path : path + '.html'
    const found = Object.hasOwn(files, key) && key !== '404.html'
    const file = found ? key : '404.html'
    res.writeHead(found ? 200 : 404, {
      ...headers,
      'Content-Type': types[extname(file)] || 'text/plain',
    })
    res.end(files[file])
  })
  await new Promise<void>((ready) => server!.listen(0, '127.0.0.1', ready))
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Could not start website tests')
  origin = 'http://127.0.0.1:' + address.port
})
test.afterAll(() => {
  server?.close()
})
test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    expect(url.origin).toBe(origin)
    expect(route.request().method()).toBe('GET')
    await route.continue()
  })
})
async function download(page: Page, label: string) {
  const wait = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download ' + label, exact: true }).click()
  const file = await wait
  return { name: file.suggestedFilename(), data: readFileSync(await file.path()) }
}
test('website exports real files in all four formats without transmitting table data', async ({
  page,
}) => {
  const response = await page.goto(origin + '/')
  expect(response?.headers()['content-security-policy']).toContain("connect-src 'none'")
  expect(response?.headers()['referrer-policy']).toBe('no-referrer')
  const book = await download(page, 'Excel')
  expect(book.name).toBe('product-sales.xlsx')
  expect(strFromU8(unzipSync(book.data)['xl/worksheets/sheet1.xml'])).toContain('Headphones')
  await page.getByRole('button', { name: 'CSV', exact: true }).click()
  expect((await download(page, 'CSV')).data.toString()).toContain('Camera,52,"$18,200",21.6%')
  await page.getByRole('button', { name: 'JSON', exact: true }).click()
  const rows = JSON.parse((await download(page, 'JSON')).data.toString())
  expect(rows).toHaveLength(4)
  expect(rows[2]).toEqual({ Product: 'Smartwatch', Units: '74', Revenue: '$11,100', Growth: '-3.1%' })
  await page.getByRole('button', { name: 'TSV', exact: true }).click()
  expect((await download(page, 'TSV')).data.toString()).toContain('Keyboard\t96\t$7,680\t8.5%')
})
test('paste, preview, formula handling, clipping and reset stay in the tab', async ({ page }) => {
  await page.goto(origin + '/')
  await page.evaluate(() => document.fonts.ready)
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.locator('#paste').click()
  const input = page.getByLabel('Table data')
  await input.fill('heading')
  await page.locator('#preview').click()
  await expect(page.getByRole('alert')).toContainText('Add a data row')
  await input.fill('Code;Text\n001;=1+1\n002;<b>hello</b>\n003;Bakı\n004;"two;words"\n005;Last')
  await page.locator('#preview').click()
  await expect(page.locator('#summary')).toContainText('Partial preview')
  await expect(page.locator('tbody b')).toHaveCount(0)
  await expect(page.locator('tbody')).toContainText('<b>hello</b>')
  await page.locator('[data-format="csv"]').click()
  const result = await download(page, 'CSV')
  expect(result.name).toBe('table.csv')
  expect(result.data.toString()).toContain("001,'=1+1\r\n002,<b>")
  expect(result.data.toString()).toContain('005,Last')
  await page.locator('#reset').click()
  await expect(page.locator('table')).toContainText('Headphones')
  await page.locator('#paste').click()
  await expect(input).toHaveValue('')
  await input.fill('A\tB\nC\tD')
  await page.locator('#headings').uncheck()
  await page.locator('#preview').click()
  await page.locator('[data-format=json]').click()
  expect(JSON.parse((await download(page, 'JSON')).data.toString())).toEqual([
    ['A', 'B'],
    ['C', 'D'],
  ])
  expect(requests.filter((url) => url.startsWith('http') && url !== origin + '/mark.svg')).toEqual([])
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
})
test('install, help and policy links work and the Chrome download is exactly the tested ZIP', async ({
  page,
}) => {
  await page.goto(origin + '/')
  await page.getByText('How it works', { exact: true }).first().click()
  await expect(page).toHaveURL(origin + '/#how')
  if (storeId) {
    await expect(page.getByText('Get for Chrome')).toHaveAttribute(
      'href',
      'https://chromewebstore.google.com/detail/' + storeId,
    )
    await page.getByText('Install guide').click()
  } else await page.getByText('Get for Chrome').click()
  await expect(page).toHaveURL(origin + '/install')
  const wait = page.waitForEvent('download')
  await page.getByText('Download Chrome ZIP', { exact: false }).click()
  const file = await wait
  expect(file.suggestedFilename()).toBe(name)
  expect(sha(readFileSync(await file.path()))).toBe(sha(readFileSync('downloads/' + name)))
  await page.getByText('Get help', { exact: true }).click()
  await expect(page).toHaveURL(origin + '/support')
  await page.getByText('privacy policy', { exact: true }).click()
  await expect(page).toHaveURL(origin + '/privacy')
  await expect(page.locator('main')).toContainText('Website button')
  const response = await page.goto(origin + '/missing/deep/page')
  expect(response?.status()).toBe(404)
  await page.getByText('demo', { exact: true }).click()
  await expect(page.locator('#download')).toBeEnabled()
})
test('small screens keep the demo visible and guides readable', async ({ page }) => {
  test.setTimeout(80000)
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 })
    for (const route of ['/', '/privacy', '/support', '/install']) {
      await page.goto(origin + route)
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if (route === '/') {
        expect(await page.locator('.viewport').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
          true,
        )
        await expect(page.locator('#download')).toBeEnabled()
      }
    }
  }
})
