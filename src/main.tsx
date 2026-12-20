import { createRoot } from 'react-dom/client'
import { Panel } from './panel'
import style from './panel.css?inline'

declare global {
  interface Window {
    __lknzmzdTableXtract?: () => void
  }
}

function openPanel() {
  const previous = document.activeElement
  const host = document.createElement('div')
  host.setAttribute('popover', 'manual')
  const rules = {
    all: 'initial',
    position: 'fixed',
    inset: '0',
    padding: '0',
    margin: '0',
    border: 'none',
    width: '100vw',
    height: '100dvh',
    background: 'transparent',
    overflow: 'visible',
    'pointer-events': 'none',
    'z-index': '2147483647',
  }
  for (const [name, value] of Object.entries(rules)) host.style.setProperty(name, value, 'important')
  const root = host.attachShadow({ mode: __DEMO__ ? 'open' : 'closed' })
  const css = new CSSStyleSheet()
  css.replaceSync(style)
  root.adoptedStyleSheets = [css]
  const target = document.createElement('div')
  root.appendChild(target)
  document.documentElement.appendChild(host)
  if (typeof host.showPopover === 'function') host.showPopover()
  let font: FontFace | undefined
  if (!__DEMO__) {
    const bytes = Uint8Array.from(atob(__FONT__), (c) => c.charCodeAt(0))
    font = new FontFace('TXTInter', bytes, { weight: '100 900', style: 'normal' })
    document.fonts.add(font)
  }
  const renderer = createRoot(target)
  const close = () => {
    renderer.unmount()
    if (font) document.fonts.delete(font)
    host.remove()
    delete window.__lknzmzdTableXtract
    if (__DEMO__) document.body.classList.remove('has-tool')
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
  }
  window.__lknzmzdTableXtract = close
  if (__DEMO__) document.body.classList.add('has-tool')
  renderer.render(<Panel host={host} root={root} close={close} />)
}
if (__DEMO__) {
  document.addEventListener('demo-open', () => {
    if (!window.__lknzmzdTableXtract) openPanel()
  })
  if (innerWidth > 1000) openPanel()
} else if (window.__lknzmzdTableXtract) window.__lknzmzdTableXtract()
else openPanel()
