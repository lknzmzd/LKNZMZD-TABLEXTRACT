// Run only on an explicitly provided preview or production URL. No account or API key needed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

assert(process.argv[2], 'Pass the root URL of the Pages deployment to check')
const site = new URL(process.argv[2])
assert(site.href === site.origin + '/', 'Expected a root URL without credentials, query or fragment')
assert(
  site.protocol === 'https:' ||
    (site.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(site.hostname)),
  'Use HTTPS for hosted sites',
)
const { version } = JSON.parse(readFileSync('public/manifest.json'))
const file = 'TableXtract-' + version + '-Chrome.zip'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const expected = sha(readFileSync('downloads/' + file))
async function get(path, status = 200) {
  const res = await fetch(new URL(path, site), { redirect: 'error', signal: AbortSignal.timeout(20000) })
  assert.equal(res.status, status, path + ' returned ' + res.status)
  console.log(res.status, path)
  return res
}
for (const [path, needle] of [
  ['/', 'v' + version],
  ['/install', '/downloads/' + file],
  ['/support', 'TableXtract support'],
  ['/privacy', 'TableXtract privacy policy'],
]) {
  const response = await get(path)
  assert(
    response.headers.get('content-security-policy')?.includes("connect-src 'none'"),
    'Check _headers',
  )
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer')
  assert((await response.text()).includes(needle), path + ' content mismatch')
}
for (const path of ['/site.js', '/site.css', '/inter.woff2', '/mark.svg']) {
  const response = await get(path)
  assert(
    sha(new Uint8Array(await response.arrayBuffer())) === sha(readFileSync('cloudflare' + path)),
    path + ' differs from local build',
  )
}
const zip = await get('/downloads/' + file)
assert.equal(
  sha(new Uint8Array(await zip.arrayBuffer())),
  expected,
  'Chrome ZIP differs from repository',
)
const sums = await get('/downloads/SHA256SUMS')
assert.equal((await sums.text()).trim(), expected + '  ' + file)
const missing = await get('/missing/tablextract-page', 404)
assert((await missing.text()).includes('Page not found'))
console.log('Verified TableXtract', version, 'at', site.origin, 'Chrome ZIP SHA-256', expected)
