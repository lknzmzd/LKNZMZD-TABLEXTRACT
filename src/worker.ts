// Access starts with the user's action and is scoped to the current tab.
chrome.action.onClicked.addListener(async (tab) => {
  const tabId = tab.id
  if (tabId === undefined) return
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['tablextract.js'] })
    await chrome.action.setBadgeText({ tabId, text: '' })
    await chrome.action.setTitle({ tabId, title: 'Open or close TableXtract' })
  } catch {
    // Chrome service pages and some viewers block injection.
    await Promise.allSettled([
      chrome.action.setBadgeBackgroundColor({ tabId, color: '#a23840' }),
      chrome.action.setBadgeText({ tabId, text: '!' }),
      chrome.action.setTitle({
        tabId,
        title: 'This page blocked TableXtract. Try a regular web page with a table.',
      }),
    ])
  }
})
export {}
