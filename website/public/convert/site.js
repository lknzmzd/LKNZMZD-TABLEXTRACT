'use strict'
;(() => {
  const links = window.TableXtractLinks
  const release = window.TableXtractRelease
  const icons = {
    puzzle:
      'M8 3H4a1 1 0 0 0-1 1v5a3 3 0 1 1 0 6v5a1 1 0 0 0 1 1h5a3 3 0 1 1 6 0h5a1 1 0 0 0 1-1v-5a3 3 0 1 0 0-6V4a1 1 0 0 0-1-1h-5a3.5 3.5 0 0 1-7 0Z',
    table: 'M3 4h18v16H3z M3 9h18M3 14.5h18M9 9v11M15 9v11',
    chevron: 'm6 9 6 6 6-6',
    copy: 'M9 9h12v12H9z M15 5V3H3v12h2',
    clipboard: 'M8 5H5v16h14V5h-3M8 3h8v5H8z M9 13h6M9 17h4',
    file: 'M6 3h8l5 5v13H5V3ZM14 3v6h5M9 13h6M9 17h6',
    excel: 'M5 3H15l4 4v14H5z M14 3v5h5 M9 12l5 6m0-6-5 6',
    columns: 'M4 3h16v18H4z M4 8h16M9 8v13M15 8v13',
    braces:
      'M9 3H8Q5 3 5 7v2q0 3-3 3 3 0 3 3v2q0 4 3 4h1 M15 3h1q3 0 3 4v2q0 3 3 3-3 0-3 3v2q0 4-3 4h-1',
    folder: 'M2 6Q2 4 4 4h5l2 3h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20',
    download: 'M4 15v4q0 1 2 1h12q2 0 2-1v-4M12 3v12M7 10l5 5 5-5',
    shield: 'M12 2c2 2 5 3 8 4v6q0 6-8 10-8-4-8-10V6c3-1 6-2 8-4ZM8.5 12l2.5 2.5 5-5',
    book: 'M12 6Q8 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
    x: 'M6 6l12 12M6 18 18 6',
    menu: 'M3 6h18M3 12h18M3 18h18',
    check: 'm4 12 5 5L20 6',
    filter: 'M3 5h18l-7 8v5l-4 2v-7z',
    pointer: 'M3 2l6 19 3-7 7 7 2-2-7-7 7-3Z',
    github:
      'M9 22v-4c-4 1-5-2-5-2m11 6v-4q0-2-1-2c5-1 7-3 7-7 0-1-.5-2.5-2-4 .2-1.6 0-2-.2-3-2 .2-3 .8-4 1.5a11 11 0 0 0-6 0C8 3 6 2 5 2q-1 1 0 3Q3 7 3 9c0 4 2 6 7 7q-1 1-1 2',
    cloud: 'M4 18a4 4 0 1 1 2-7 6.5 6.5 0 1 1 13 1 3 3 0 1 1 0 6H4z',
  }
  function icon(name) {
    if (name === 'chrome')
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4.3"/><path d="M12 7.7h9M8.25 14.15l-4.5-7.8M15.75 14.15l-4.5 7.8"/></svg>'
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="' +
      icons[name] +
      '"/></svg>'
    )
  }
  const brand =
    '<a class="brand" href="/"><img src="/mark.svg" width="36" height="36" alt="">TableXtract</a>'
  const header = document.querySelector('tx-header')
  if (header)
    header.innerHTML = `<header class="mast"><div class="wrap nav">${brand}
<nav id="main-nav" aria-label="Primary">
<a href="/convert/">Converter</a><a href="/app/">Web app</a><a href="/docs/">Docs</a><a href="/privacy">Privacy</a></nav>
<div class="right"><a class="source" data-link="github" aria-label="GitHub" title="Source on GitHub">${icon('github')}</a>
<button class="button small primary" data-install>${icon('chrome')}Get extension</button>
<button class="hamburger" aria-controls="main-nav" aria-expanded="false" aria-label="Menu">${icon('menu')}</button></div></div></header>`
  const footer = document.querySelector('tx-footer')
  if (footer)
    footer.innerHTML = `<footer class="foot"><div class="wrap"><div>${brand}<p>Built by LKNZMZD</p></div><nav aria-label="Footer"><a href="/app/">Web app</a><a href="/docs/">Documentation</a><a href="/privacy">Privacy</a><a data-link="support">Support</a><a data-link="github">GitHub</a><a href="/cloudflare/">Cloudflare setup</a></nav></div></footer>`
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-labelledby', 'install-title')
  dialog.innerHTML = `<div class="install"><button class="close" data-close aria-label="Close">${icon('x')}</button>
<img src="/mark.svg" width="44" height="44" alt=""><h2 id="install-title">Get TableXtract for Chrome</h2>
<p>Release <span data-version></span> for desktop Chrome. This is a manual installation from a ZIP file.</p>
<ol><li>Download and extract the ZIP into a permanent folder.</li>
<li>Open <code>chrome://extensions</code> and enable <strong>Developer mode</strong>.</li>
<li>Choose <strong>Load unpacked</strong> and select the extracted folder containing <code>manifest.json</code>.</li></ol>
<a class="button primary" data-package>${icon('download')}Download Chrome ZIP</a>
<p><a href="/docs/#install">Installation and update guide</a></p></div>`
  document.body.append(dialog)
  function install() {
    if (
      /^https:\/\/chromewebstore\.google\.com\/detail\/(?:[A-Za-z0-9_-]+\/)?[a-p]{32}\/?$/.test(
        release.storeUrl,
      )
    )
      location.assign(release.storeUrl)
    else dialog.showModal()
  }
  document.querySelectorAll('[data-install]').forEach((b) => b.addEventListener('click', install))
  document.querySelectorAll('[data-version]').forEach((el) => (el.textContent = 'v' + release.version))
  document.querySelectorAll('[data-package]').forEach((el) => {
    el.href = release.package
    el.download = release.package.split('/').pop()
  })
  document.querySelectorAll('[data-sha]').forEach((el) => (el.textContent = release.sha256))
  document.querySelectorAll('[data-link]').forEach((el) => {
    el.href = links[el.dataset.link]
    el.rel = 'noopener noreferrer'
    el.target = '_blank'
  })
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
  document
    .querySelectorAll('[data-close]')
    .forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()))
  document.querySelectorAll('dialog').forEach((box) =>
    box.addEventListener('click', (e) => {
      if (e.target !== box) return
      const b = box.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        box.close()
    }),
  )
  const menu = document.querySelector('.hamburger')
  const closeMenu = () => {
    menu?.setAttribute('aria-expanded', 'false')
    header?.classList.remove('open')
  }
  menu?.addEventListener('click', () =>
    menu.setAttribute('aria-expanded', String(header.classList.toggle('open'))),
  )
  document.addEventListener('click', (e) => {
    if (!menu?.contains(e.target)) closeMenu()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu()
  })
  document.querySelectorAll('#main-nav a').forEach((a) => {
    if (a.pathname === location.pathname && !a.hash) a.setAttribute('aria-current', 'page')
  })
})()
