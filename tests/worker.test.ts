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
  vi.stubGlobal('chrome', { action, scripting: { executeScript } })
  await import('../src/worker')
  return { action, executeScript, click: action.onClicked.addListener.mock.calls[0][0] }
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
