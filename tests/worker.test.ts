import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function worker() {
  const action = {
    onClicked: { addListener: vi.fn() },
    setBadgeText: vi.fn(),
    setTitle: vi.fn(),
    setBadgeBackgroundColor: vi.fn(),
  }
  const executeScript = vi.fn().mockResolvedValue([])
  const onMessage = { addListener: vi.fn() }
  const create = vi.fn().mockResolvedValue({})
  const runtime = {
    id: 'myextension',
    getURL: (path: string) => 'chrome-extension://myextension/' + path,
    onMessage,
  }
  vi.stubGlobal('__WEBSITE__', '')
  vi.stubGlobal('chrome', { action, scripting: { executeScript }, runtime, tabs: { create } })
  await import('../src/worker')
  return {
    action,
    executeScript,
    create,
    message: onMessage.addListener.mock.calls[0][0],
    click: action.onClicked.addListener.mock.calls[0][0],
  }
}

it('only injects the bundled panel into the activated tab', async () => {
  const { executeScript, click, action } = await worker()
  expect(executeScript).not.toHaveBeenCalled()
  await click({})
  expect(executeScript).not.toHaveBeenCalled()
  await click({ id: 42 })
  expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 42 }, files: ['tablextract.js'] })
  expect(action.setBadgeText).toHaveBeenCalledWith({ tabId: 42, text: '' })
})
it('flags an unavailable tab without attempting any broader access', async () => {
  const { executeScript, click, action } = await worker()
  executeScript.mockRejectedValueOnce(new Error('blocked'))
  await click({ id: 10 })
  expect(executeScript).toHaveBeenCalledTimes(1)
  expect(action.setBadgeText).toHaveBeenCalledWith({ tabId: 10, text: '!' })
})

it('opens the fixed Website tab only for the panel action and passes no page data', async () => {
  const { create, message } = await worker()
  const respond = vi.fn()
  const sender = { id: 'myextension', frameId: 0, tab: { id: 42, url: 'https://example.test/private' } }
  message('open-website', { ...sender, id: 'another' }, respond)
  message('open-website', { ...sender, frameId: 2 }, respond)
  message('open-website', { ...sender, tab: undefined }, respond)
  message({ type: 'open-website', url: 'https://example.test/' }, sender, respond)
  expect(create).not.toHaveBeenCalled()
  expect(message('open-website', sender, respond)).toBe(true)
  expect(create).toHaveBeenCalledWith({ url: 'chrome-extension://myextension/website.html' })
  await Promise.resolve()
  expect(respond).toHaveBeenCalledWith(true)
})

it('uses the build-time hosted origin when enabled and reports a tab failure', async () => {
  const { create, message } = await worker()
  vi.stubGlobal('__WEBSITE__', 'https://tablextract.lknzmzd.com/')
  const respond = vi.fn()
  create.mockRejectedValueOnce(new Error('Tab unavailable'))
  message('open-website', { id: 'myextension', frameId: 0, tab: { id: 42 } }, respond)
  await Promise.resolve()
  expect(create).toHaveBeenCalledWith({ url: 'https://tablextract.lknzmzd.com/' })
  expect(respond).toHaveBeenCalledWith(false)
})
