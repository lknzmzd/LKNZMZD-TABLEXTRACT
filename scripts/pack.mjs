import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'

function collect(source, destination, entries) {
  if (statSync(source).isDirectory()) {
    for (const entry of readdirSync(source).sort())
      collect(
        source + '/' + entry,
        destination + entry + (statSync(source + '/' + entry).isDirectory() ? '/' : ''),
        entries,
      )
  } else entries[destination] = new Uint8Array(readFileSync(source))
}

mkdirSync('release', { recursive: true })
const ext = {}
collect('dist', '', ext)
const manifest = JSON.parse(readFileSync('dist/manifest.json', 'utf8'))
assert.equal(manifest.manifest_version, 3)
assert.equal(manifest.version, JSON.parse(readFileSync('package.json', 'utf8')).version)
assert.deepEqual(manifest.permissions, ['activeTab', 'scripting', 'storage'])
assert(!manifest.host_permissions && !manifest.content_scripts)
for (const name of [
  ...Object.values(manifest.icons),
  manifest.background.service_worker,
  'tablextract.js',
])
  assert(ext[name]?.length)
function zip(name, files) {
  const packed = zipSync(files, { level: 9, mtime: new Date(2000, 0, 1, 0, 0, 0) })
  const check = unzipSync(packed)
  for (const key in files) assert.deepEqual(check[key], files[key])
  writeFileSync('release/' + name, packed)
  console.log(name, Object.keys(files).length, 'files verified')
}
zip('TableXtract-Chrome.zip', ext)
const src = {}
for (const name of [
  'src',
  'public',
  'demo',
  'website',
  'CLOUDFLARE.md',
  'tests',
  'scripts',
  '.github',
  '.gitignore',
  '.prettierrc',
  'README.md',
  'PRIVACY.md',
  'SUPPORT.md',
  'store',
  'CHROME-TESTS.md',
  'qa',
  'package.json',
  'package-lock.json',
  'playwright.config.ts',
  'tsconfig.json',
  'vitest.config.ts',
]) {
  collect(name, 'LKNZMZD-TABLEXTRACT/' + name + (statSync(name).isDirectory() ? '/' : ''), src)
}
// The hosted installer serves the checked Chrome package. Include only that
// release input in a source archive, and omit older builds and publisher kits.
const download = 'downloads/TableXtract-' + manifest.version + '-Chrome.zip'
src['LKNZMZD-TABLEXTRACT/' + download] = new Uint8Array(readFileSync('release/TableXtract-Chrome.zip'))
const sum = createHash('sha256')
  .update(src['LKNZMZD-TABLEXTRACT/' + download])
  .digest('hex')
src['LKNZMZD-TABLEXTRACT/downloads/SHA256SUMS'] = new Uint8Array(
  Buffer.from(sum + '  ' + download + '\n'),
)
zip('TableXtract-Source.zip', src)
