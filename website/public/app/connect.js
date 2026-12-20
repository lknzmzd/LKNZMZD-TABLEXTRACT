'use strict'
;(() => {
  const form = document.querySelector('#import-form')
  const field = form.querySelector('textarea')
  const error = form.querySelector('.error')
  form.addEventListener(
    'submit',
    (e) => {
      if (field.value.length <= 2000000) return
      e.preventDefault()
      e.stopImmediatePropagation()
      error.textContent = 'Use up to 2 million characters.'
    },
    true,
  )
  if (location.hash !== '#import') return
  history.replaceState(null, '', location.pathname)
  const source = window.opener
  let timeout
  function done() {
    clearTimeout(timeout)
    window.removeEventListener('message', receive)
    window.opener = null
  }
  function failed() {
    done()
    document.querySelector('#paste').click()
    error.textContent = 'The table could not be transferred. Paste your data here.'
  }
  function receive(e) {
    if (e.origin !== location.origin || e.source !== source || e.data?.type !== 'tx-data') return
    const { text, headers } = e.data
    if (
      typeof text !== 'string' ||
      !text.trim() ||
      text.length > 2000000 ||
      typeof headers !== 'boolean'
    )
      return failed()
    done()
    document.querySelector('#paste').click()
    field.value = text
    document.querySelector('#has-headers').checked = headers
    form.requestSubmit()
  }
  if (!source) return failed()
  window.addEventListener('message', receive)
  timeout = setTimeout(failed, 5000)
  source.postMessage('tx-ready', location.origin)
})()
