// Assemble the publisher kit from a strict allowlist. Only upload/ contains executable files.
import { readFileSync as file, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { unzipSync, zipSync } from 'fflate'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const zip = file('release/TableXtract-Chrome.zip')
const ext = unzipSync(zip)
const runtime = [
  'manifest.json',
  'worker.js',
  'tablextract.js',
  'NOTICES.txt',
  'icon16.png',
  'icon32.png',
  'icon48.png',
  'icon128.png',
  'website.html',
  'install.html',
  'support.html',
  'privacy.html',
  'site.js',
  'site.css',
  'mark.svg',
  'inter.woff2',
]
assert.deepEqual(Object.keys(ext).sort(), runtime.sort(), 'Unexpected file in Chrome upload')
for (const name of runtime)
  assert(Buffer.from(ext[name]).equals(file('dist/' + name)), name + ' differs from the build')
const manifest = JSON.parse(Buffer.from(ext['manifest.json']).toString('utf8'))
const { name, version, description } = manifest
const upload = 'TableXtract-' + version + '-Chrome.zip'
const bundle = 'TableXtract-' + version + '-Store-Kit.zip'
assert.equal(version, JSON.parse(file('package.json')).version)
assert.equal(manifest.manifest_version, 3)
assert.equal(manifest.background.service_worker, 'worker.js')
assert.deepEqual(manifest.permissions, ['activeTab', 'scripting', 'storage'])
for (const key of [
  'host_permissions',
  'optional_host_permissions',
  'optional_permissions',
  'content_scripts',
  'externally_connectable',
  'update_url',
  'key',
])
  assert(!(key in manifest), key)
assert(name.length > 0 && name.length <= 75 && description.length > 0 && description.length <= 132)
for (const script of ['worker.js', 'tablextract.js', 'site.js']) {
  const code = Buffer.from(ext[script]).toString('utf8')
  // Regression check for common networking and dynamic code entry points.
  // Never rely on this check alone for a remote-code or privacy review.
  assert.doesNotMatch(
    code,
    /\b(?:fetch|eval|import|sendBeacon)\s*\(|\b(?:XMLHttpRequest|WebSocket|EventSource)\b|new\s+Function\s*\(/,
  )
}
for (const size of [16, 32, 48, 128]) {
  const icon = 'icon' + size + '.png'
  assert.equal(manifest.icons[size], icon)
  assert.equal(manifest.action.default_icon[size], icon)
  const m = await sharp(ext[icon]).metadata()
  assert.equal(m.width, size)
  assert.equal(m.height, size)
  assert.equal(m.format, 'png')
}
const kit = {}
function add(path, bytes) {
  assert(!kit[path] && !path.includes('..') && !path.startsWith('/') && bytes.length, path)
  kit[path] = new Uint8Array(bytes)
}
add('upload/' + upload, zip)
const art = [
  ['artwork/icon-128.png', 128, 128],
  ['artwork/promo-440x280.png', 440, 280],
  ['artwork/marquee-1400x560.jpg', 1400, 560],
  ...['01-preview', '02-pick', '03-custom', '04-merges', '05-sheets'].map((n) => [
    'screenshots/' + n + '.png',
    1280,
    800,
  ]),
]
const hashes = new Set()
for (const [path, w, h] of art) {
  const bytes = file('store/' + path)
  const m = await sharp(bytes).metadata()
  assert.equal(m.format, path.endsWith('.jpg') ? 'jpeg' : 'png')
  assert.equal(m.width, w, path)
  assert.equal(m.height, h, path)
  assert.equal(m.space, 'srgb', path)
  assert.equal(m.depth, 'uchar', path)
  assert(!m.exif && !m.xmp, path)
  assert(!hashes.has(sha(bytes)), 'Repeated artwork')
  hashes.add(sha(bytes))
  if (w === 128) {
    assert(m.hasAlpha && bytes.equals(Buffer.from(ext['icon128.png'])))
    const data = await sharp(bytes).extractChannel('alpha').raw().toBuffer()
    let left = w,
      top = h,
      right = 0,
      bottom = 0
    for (const [i, alpha] of data.entries())
      if (alpha) {
        const x = i % w,
          y = Math.floor(i / w)
        left = Math.min(x, left)
        top = Math.min(y, top)
        right = Math.max(x, right)
        bottom = Math.max(y, bottom)
      }
    assert.deepEqual(
      [left, top, right, bottom],
      [16, 16, 111, 111],
      'Expected a 96px square mark with transparent margins',
    )
  } else assert(!m.hasAlpha && m.channels === 3, path)
  add(path, bytes)
}
for (const path of [
  'README.md',
  'listing/dashboard.md',
  'listing/description.txt',
  'listing/privacy-fields.md',
  'listing/reviewer-instructions.txt',
  'listing/release-notes.txt',
]) {
  const bytes = file('store/' + path)
  const copy = bytes.toString('utf8')
  assert.doesNotMatch(copy, /TODO|FIXME|YOUR_EMAIL|YOUR_URL|\/workspace\/|\/mnt\/data\//)
  if (path === 'listing/dashboard.md')
    for (const field of [name, version, description, 'SUPPORT.md', 'PRIVACY.md'])
      assert(copy.includes(field), 'Missing ' + field)
  if (path === 'listing/privacy-fields.md')
    for (const perm of manifest.permissions) assert(copy.includes('## ' + perm))
  if (path.endsWith('description.txt')) assert(copy.trim().length < 16000)
  if (path.endsWith('instructions.txt')) assert(copy.trim().length <= 500)
  if (path === 'README.md') assert(copy.includes(upload) && copy.includes(bundle))
  add(path, bytes)
}
for (const path of ['PRIVACY.md', 'SUPPORT.md', 'CHROME-TESTS.md']) add(path, file(path))
assert(file('CHROME-TESTS.md', 'utf8').includes(sha(zip)), 'Stale Chrome report')
for (const path of ['qa/desktop.json', 'qa/repeat.json']) {
  const bytes = file(path)
  const result = JSON.parse(bytes)
  assert.equal(result.version, version, path)
  assert.equal(result.packageSHA256, sha(zip), path)
  assert.equal(result.cases.length, 6)
  assert(result.cases.find((c) => c.id === 'sort')?.website, 'Missing Website tab test')
  assert.equal(new Set(result.cases.map((c) => c.url)).size, 5)
  for (const c of result.cases) {
    assert(c.pass && c.open && c.close && c.reopen && c.unchanged && c.escape, c.id)
    for (const fmt of ['xlsx', 'csv', 'json', 'tsv']) assert(c.files[fmt]?.size > 0, c.id + ' ' + fmt)
  }
  assert.equal(
    result.cases.reduce((count, c) => count + Object.keys(c.files).length, 0),
    30,
  )
  add(path, bytes)
}
const lines = Object.keys(kit)
  .sort()
  .map((path) => sha(kit[path]) + '  ' + path)
add('SHA256SUMS', Buffer.from(lines.join('\n') + '\n'))
const packed = zipSync(kit, { level: 9, mtime: new Date(2000, 0, 1) })
const check = unzipSync(packed)
for (const [path, data] of Object.entries(kit)) assert.deepEqual(check[path], data, path)
writeFileSync('release/' + bundle, packed)
console.log(
  name,
  version,
  '| ZIP',
  sha(zip),
  '| store kit',
  sha(packed),
  Object.keys(kit).length,
  'files verified',
)
