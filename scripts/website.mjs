import { build } from 'vite'
import { readFileSync as file, writeFileSync as save, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { readdirSync, cpSync, statSync } from 'node:fs'
const root = 'website/public'
const { version } = JSON.parse(file('public/manifest.json'))
const pkg = 'TableXtract-' + version + '-Chrome.zip'
// Extend the release site without changing the bundled extension or its versioned archive.
const demo = 'TableXtract-Demo.html'
const { storeId } = JSON.parse(file('website/links.json'))
const storeUrl = storeId ? 'https://chromewebstore.google.com/detail/' + storeId : ''
const checksums = file('downloads/SHA256SUMS', 'utf8')
function verify(name) {
  const digest = createHash('sha256')
    .update(file('downloads/' + name))
    .digest('hex')
  assert(checksums.includes(digest + '  downloads/' + name), 'Unverified release file ' + name)
  return digest
}
const sha256 = verify(pkg)
assert(file(demo).length > 10000)
assert.equal(
  JSON.parse(new TextDecoder().decode(unzipSync(file('downloads/' + pkg))['manifest.json'])).version,
  version,
)
for (const dir of ['assets', 'downloads', 'app']) mkdirSync(root + '/' + dir, { recursive: true })
// The release builder has verified the current Chrome ZIP and generated the policy and support pages.
for (const name of readdirSync('cloudflare')) {
  if (name.endsWith('.html')) {
    const html = file('cloudflare/' + name, 'utf8')
      .replace('<nav aria-label="Main">', '<nav aria-label="Main"><a href="/app/">Web app</a>')
      .replace(
        '<nav aria-label="Resources">',
        '<nav aria-label="Resources"><a href="/convert/">File converter</a><a href="/docs/">Docs</a><a href="/cloudflare/">Cloudflare setup</a>',
      )
      .replace(
        '<p class="trust">',
        '<div class="more-tools"><a href="/convert/">Convert a file</a><a href="/app/">Open web app</a><a href="/docs/">Read the guide</a></div><p class="trust">',
      )
      .replace('</head>', '<link rel="stylesheet" href="/navigation.css"></head>')
      .replace(
        '<h2>Offline demo and support</h2>',
        '<h2>File converter and web app</h2><p>The converter reads the chosen file in memory. Open in web app transfers the text and header choice directly to a new tab on this site, using a browser message. No rows enter the URL. Remove imported data or reload each tab separately. The web app stores only named presets you save in local browser storage. Delete them under Presets or clear site data.</p><h2>Offline demo and support</h2>',
      )
    save(root + '/' + name, (name === 'index.html' ? lknzmzdPublicSeo(html) : html).replace(/[ \t]+$/gm, ''))
  } else if (name !== '_headers') cpSync('cloudflare/' + name, root + '/' + name, { recursive: true })
}
assert(file(root + '/index.html', 'utf8').includes('/convert/'))
assert(file(root + '/privacy.html', 'utf8').includes('File converter and web app'))
save(
  root + '/_headers',
  file('website/_headers', 'utf8').replace(
    "style-src 'self';",
    "style-src 'self'; font-src 'self' data:;",
  ) + '\n/release.js\n  Cache-Control: no-cache\n/convert/links.js\n  Cache-Control: no-cache\n',
)
save(
  root + '/release.js',
  'window.TableXtractRelease = Object.freeze(' +
    JSON.stringify({ version, storeUrl, package: '/downloads/' + pkg, sha256 }) +
    ');\n',
)
const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    minify: 'esbuild',
    lib: { entry: 'scripts/website-engine.ts', name: 'TXEngine', formats: ['iife'] },
  },
})
const chunks = result[0].output
assert.equal(chunks.length, 1)
save(root + '/assets/engine.js', chunks[0].code)
// The web workspace uses the same tested panel. Externalize scripts for Cloudflare CSP.
let page = file(demo, 'utf8')
let index = 0
page = page.replace(/<script>([\s\S]*?)<\/script>/g, (_, source) => {
  const name = 'bundle-' + ++index + '.js'
  save(root + '/app/' + name, source)
  return '<script src="/app/' + name + '"></script>'
})
assert.equal(index, 2)
page = page
  .replace(/<style>([\s\S]*?)<\/style>/, (_, css) => {
    save(
      root + '/app/workspace.css',
      css + '\n.brand{text-decoration:none;color:#191b2b}.wrap .demo-label{white-space:nowrap}\n',
    )
    return '<link rel="stylesheet" href="/app/workspace.css">'
  })
  .replace('TableXtract · LKNZMZD extension demo', 'TableXtract · Web app')
  .replace('<div class="brand">', '<a class="brand" href="/" aria-label="TableXtract home">')
  .replace('</svg>LKNZMZD</div>', '</svg>LKNZMZD</a>')
  .replace('Extension demo', 'Web app')
  .replace('Warehouse report', 'Table workspace')
  .replace('Offline demo ·', 'Local processing ·')
  .replace('This offline demo runs', 'This web app runs')
  .replace('The demo keeps', 'This tab keeps')
page = page
  .replace(
    '<li>Download and extract the extension ZIP.</li>',
    '<li><a href="/docs/#install" target="_blank" rel="noopener">Download the extension</a> and extract the ZIP.</li>',
  )
  .replace(' maxlength="2000000"', '')
  .replace('</body>', '<script src="/app/connect.js"></script></body>')
assert(page.includes('/app/connect.js') && page.includes('/docs/#install'))
save(root + '/app/index.html', page)
const lines = Array.from({ length: 38 }, (_, i) => {
  const h = i * 4.8
  return (
    '<path d="M-50 ' +
    (527 + h) +
    ' C345 ' +
    (785 - h * 1.55) +
    ' 625 ' +
    (236 + h * 2.7) +
    ' 935 ' +
    (391 + h * 0.9) +
    ' S1300 ' +
    (362 + h) +
    ' 1500 ' +
    (83 + h * 1.12) +
    '"/>'
  )
}).join('')
save(
  root + '/assets/mesh.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 650" preserveAspectRatio="none" fill="none"><defs><linearGradient id="l"><stop stop-color="#ab87fc" stop-opacity=".22"/><stop offset=".18" stop-color="#b497f8" stop-opacity=".025"/><stop offset=".49" stop-color="#986ff3" stop-opacity=".24"/><stop offset="1" stop-color="#8455f1" stop-opacity=".5"/></linearGradient><pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="1" fill="#a990fc"/></pattern><linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".45" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white" stop-opacity=".46"/></linearGradient><mask id="m"><rect width="1440" height="650" fill="url(#fade)"/></mask></defs><rect mask="url(#m)" width="1440" height="650" fill="url(#dots)"/><g stroke="url(#l)" stroke-width=".92">${lines}</g></svg>`,
)
const files = Object.create(null)
for (const path of readdirSync(root, { recursive: true }).sort()) {
  const key = path.replaceAll('\\', '/')
  assert(!key.split('/').some((part) => part.startsWith('.')), 'Unexpected hidden file in static output')
  if (statSync(root + '/' + path).isFile()) files[key] = new Uint8Array(file(root + '/' + path))
}
assert.deepEqual(
  Object.keys(files).filter((name) => name.startsWith('downloads/') && name.endsWith('.zip')),
  ['downloads/' + pkg],
)
// Both Workers and Pages serve exactly the same tree.
cpSync(root, 'cloudflare', { recursive: true })
const zip = zipSync(files, { level: 9, mtime: new Date(2000, 0, 1) })
assert.deepEqual(unzipSync(zip), files)
mkdirSync('release', { recursive: true })
save('release/TableXtract-Cloudflare.zip', zip)
console.log('Packaged', Object.keys(files).length, 'site files. Chrome version', version)


// Public homepage metadata; never applied to demo, private, or workspace routes.
function lknzmzdPublicSeo(html) {
  const head = html.split(/<\/head>/i)[0];
  const tags = [["name","author","Ilkin Azimzade"],["name","description","Select a table on a webpage and export it to Excel, CSV, JSON or TSV. A LKNZMZD project by Ilkin Azimzade."],["property","og:type","website"],["property","og:site_name","LKNZMZD"],["property","og:title","LKNZMZD TableXtract"],["property","og:description","Select a table on a webpage and export it to Excel, CSV, JSON or TSV. A LKNZMZD project by Ilkin Azimzade."],["property","og:url","https://tablextract.lknzmzd.com/"],["name","twitter:card","summary"],["name","twitter:title","LKNZMZD TableXtract"],["name","twitter:description","Select a table on a webpage and export it to Excel, CSV, JSON or TSV. A LKNZMZD project by Ilkin Azimzade."]];
  const additions = tags.filter(([key, name]) => !new RegExp('\\b' + key + '\\s*=\\s*["\\\']' + name + '["\\\']', 'i').test(head)).map(([key, name, value]) => '<meta ' + key + '="' + name + '" content="' + value + '">');
  if (!/\brel\s*=\s*["']canonical["']/i.test(head)) additions.push("<link rel=\"canonical\" href=\"https://tablextract.lknzmzd.com/\">");
  return html.replace(/<\/head>/i, () => '\n  ' + additions.join('\n  ') + '\n</head>');
}
