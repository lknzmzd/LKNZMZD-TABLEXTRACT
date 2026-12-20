import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { createServer, type Server } from 'node:http'
import { strFromU8, unzipSync } from 'fflate'

// Register per-suite hooks so each worker can use a fresh, isolated archive server.
export function useSiteArchive() {
  let origin = process.env.SITE_TEST_ORIGIN || ''
  let server: Server | undefined
  // Serve only entries from the deployment archive in CI. Use SITE_TEST_ORIGIN
  // to run the same checks against a real Pages preview with its own headers.
  test.beforeAll(async () => {
    if (origin) return
    const files = unzipSync(readFileSync('release/TableXtract-Cloudflare.zip'))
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
      const key = path.endsWith('/') ? path + 'index.html' : extname(path) ? path : path + '.html'
      const found = Object.hasOwn(files, key) && key !== '404.html'
      const file = found ? key : '404.html'
      res.writeHead(found ? 200 : 404, {
        ...headers,
        ...(path.startsWith('downloads/') ? { 'Content-Disposition': 'attachment' } : {}),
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
    origin = process.env.SITE_TEST_ORIGIN || ''
  })
  test.beforeEach(async ({ context }) => {
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      expect(url.origin).toBe(origin)
      expect(url.search).toBe('')
      expect(route.request().method()).toBe('GET')
      await route.continue()
    })
  })

  return () => origin
}
