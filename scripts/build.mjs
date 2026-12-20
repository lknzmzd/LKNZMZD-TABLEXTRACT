import { build } from 'vite'
import { readFileSync as file, writeFileSync as save, rmSync, mkdirSync, cpSync } from 'node:fs'
import sharp from 'sharp'

const css = file('demo/demo.css', 'utf8')
const font = file(
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
).toString('base64')
const icon = file('src/mark.svg')
const mark = 'data:image/svg+xml;base64,' + icon.toString('base64')
const notices = [
  'react',
  'react-dom',
  'scheduler',
  'fflate',
  'lucide-react',
  '@fontsource-variable/inter',
]
  .map((name) => name + '\n' + file('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist', { recursive: true })
cpSync('public', 'dist', { recursive: true })
for (const n of [16, 32, 48, 128])
  await sharp(icon)
    .resize(n, n)
    .png()
    .toFile('dist/icon' + n + '.png')
save('dist/NOTICES.txt', notices)
async function bundle(entry, demo = false) {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    define: {
      __DEMO__: JSON.stringify(demo),
      __MARK__: JSON.stringify(mark),
      __FONT__: JSON.stringify(demo ? '' : font),
      'process.env.NODE_ENV': '"production"',
    },
    build: {
      write: false,
      target: 'chrome114',
      minify: 'esbuild',
      lib: { entry, name: 'TableXtract', formats: ['iife'] },
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  })
  const chunks = result[0].output
  if (chunks.length !== 1 || chunks[0].type !== 'chunk')
    throw Error('Expected a single self-contained script.')
  return chunks[0].code
}
save('dist/worker.js', await bundle('src/worker.ts'))
save('dist/tablextract.js', await bundle('src/main.tsx'))
const embed = (code) => code.replaceAll(/<\/script/gi, '<\\/script')
const html = file('demo/index.html', 'utf8')
  .replace('__STYLE__', () => css.replace('__FONT__', font))
  .replace('__LOGO__', () => mark)
const standalone = await bundle('src/main.tsx', true)
const page = await bundle('demo/demo.ts', true)
save(
  'TableXtract-Demo.html',
  html
    .replace('__PANEL_SCRIPT__', () => embed(standalone))
    .replace('__DEMO_SCRIPT__', () => embed(page)) +
    '\n<!--\n' +
    notices.replaceAll('--', '- -') +
    '\n-->',
)
console.log('Built unpacked extension in dist/ and offline TableXtract-Demo.html.')
