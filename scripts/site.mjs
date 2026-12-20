// One template for the offline extension tab and the Cloudflare deployment.
import { readFileSync as file, writeFileSync, rmSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { zipSync, unzipSync } from 'fflate'
import { marked } from 'marked'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as icons from 'lucide-react'

const read = (path) => file(path, 'utf8')
const repo = 'https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT'
const { version } = JSON.parse(read('public/manifest.json'))
const { origin, storeId, useHostedSite } = JSON.parse(read('website/links.json'))
assert.equal(version, JSON.parse(read('package.json')).version)
assert.equal(
  origin,
  'https://tablextract.lknzmzd.com',
  'Review the domain before changing the website origin',
)
assert.equal(typeof useHostedSite, 'boolean')
assert(storeId === '' || /^[a-p]{32}$/.test(storeId))
const upload = 'downloads/TableXtract-' + version + '-Chrome.zip'
const sha = (data) => createHash('sha256').update(data).digest('hex')

export const websiteURL = useHostedSite ? origin + '/' : ''
export const notices = [
  'react',
  'react-dom',
  'scheduler',
  'fflate',
  'lucide-react',
  '@fontsource-variable/inter',
]
  .map((name) => name + '\n' + read('node_modules/' + name + '/LICENSE'))
  .join('\n\n')

export async function makeSite(offline) {
  // A published Store ID updates the hosted link without repackaging the extension.
  const store = !offline && storeId && 'https://chromewebstore.google.com/detail/' + storeId
  const base = offline ? '' : '/'
  const home = offline ? 'website.html' : '/'
  const route = (path) => (offline ? path + '.html' : '/' + path)
  const files = {}
  const put = (path, bytes) => {
    files[path] = Buffer.from(bytes)
  }
  const globals = {
    base,
    home,
    repo,
    version,
    install: route('install'),
    support: route('support'),
    privacy: route('privacy'),
    download: offline ? repo + '/raw/refs/heads/main/' + upload : '/' + upload,
    checksums: offline ? repo + '/blob/main/downloads/SHA256SUMS' : '/downloads/SHA256SUMS',
    get: store || route('install'),
    store: store
      ? '<p><a class="button primary" href="' + store + '">Open Chrome Web Store</a></p>'
      : '',
  }
  const template = (html, values) =>
    html.replace(/{{([\w:]+)}}/g, (_, name) => {
      if (name.startsWith('icon:')) {
        const icon = icons[name.slice(5)]
        assert(icon, name)
        return renderToStaticMarkup(
          createElement(icon, { 'aria-hidden': true, size: 20, strokeWidth: 1.9 }),
        )
      }
      assert(Object.hasOwn(values, name), name)
      return values[name]
    })
  const layout = read('website/layout.html')
  function page(path, title, description, body) {
    const index = path === 'index'
    const content = index
      ? body
      : '<article class="wrap doc"><a href="' + home + '">← TableXtract</a>' + body + '</article>'
    const script = index ? '<script src="' + base + 'site.js" defer></script>' : ''
    put(
      offline && index ? home : path + '.html',
      template(layout, { ...globals, title, description, script, content }),
    )
  }
  page(
    'index',
    'Export web tables to Excel, CSV, JSON or TSV',
    'Choose a table and download a clean file. Try the interactive demo or install the free TableXtract Chrome extension.',
    template(read('website/home.html'), globals),
  )
  page(
    'install',
    'Install guide',
    'Download and set up TableXtract on desktop Chrome.',
    template(read('website/install.html'), globals),
  )
  for (const [path, title, description] of [
    [
      'privacy',
      'Privacy policy',
      'How TableXtract handles web tables, local settings, downloads and the website demo.',
    ],
    ['support', 'Support', 'Help with selecting tables, missing rows, downloads and file formats.'],
  ]) {
    const content = marked
      .parse(read(path.toUpperCase() + '.md'), { async: false })
      .replaceAll(repo + '/blob/main/PRIVACY.md', globals.privacy)
      .replaceAll(repo + '/blob/main/SUPPORT.md', globals.support)
    page(path, title, description, content)
  }
  put('site.css', file('website/site.css'))
  put('mark.svg', file('src/mark.svg'))
  put('inter.woff2', file('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'))
  put('NOTICES.txt', notices)
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      target: 'es2022',
      minify: 'esbuild',
      lib: { entry: 'website/demo.ts', name: 'TableXtractDemo', formats: ['iife'] },
    },
  })
  assert.equal(result[0].output.length, 1)
  put('site.js', result[0].output[0].code)
  if (!offline) {
    page(
      '404',
      'Page not found',
      'This page is unavailable.',
      '<h1>Page not found</h1><p>Return to the <a href="/">demo</a> or open <a href="/support">support</a>.</p>',
    )
    put('_headers', file('website/_headers'))
    const bytes = file(upload)
    const sum = sha(bytes) + '  ' + upload
    assert(read('downloads/SHA256SUMS').split(/\r?\n/).includes(sum), 'Unverified Chrome ZIP')
    assert.equal(JSON.parse(Buffer.from(unzipSync(bytes)['manifest.json'])).version, version)
    put(upload, bytes)
    put('downloads/SHA256SUMS', sum.replace('  downloads/', '  ') + '\n')
  }
  return files
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = await makeSite(false)
  rmSync('cloudflare', { force: true, recursive: true })
  mkdirSync('cloudflare/downloads', { recursive: true })
  for (const [name, bytes] of Object.entries(files)) writeFileSync('cloudflare/' + name, bytes)
  const zip = zipSync(files, { level: 9, mtime: new Date(2000, 0, 1) })
  const extracted = unzipSync(zip)
  for (const [path, bytes] of Object.entries(files)) assert(Buffer.from(extracted[path]).equals(bytes))
  mkdirSync('release', { recursive: true })
  const name = 'TableXtract-' + version + '-Cloudflare.zip'
  writeFileSync('release/' + name, zip)
  console.log(name, Object.keys(files).length, 'files verified', sha(zip))
}
