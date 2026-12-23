/**
 * Filters (spec 003 research R8): a filtered view is an address, and every filter is a button in a
 * GET form or a search, so the page works without JavaScript. This module swaps the results in
 * place instead of loading the whole page, as today's page did.
 *
 * Choosing a filter, or submitting a search, fetches the filtered address. Typing in a search
 * fetches it after a pause. The page that comes back replaces each part of this one marked
 * `data-filters-region` (by the region's name), and the text of the part marked
 * `data-filters-status`, so the live region that says how many are shown stays where it is. The
 * address changes to the filtered one with `history.replaceState`. Focus stays on the control it
 * was on, matched by `data-filters-key`, and the page does not scroll.
 *
 * A form that carries the value of another control (a hidden input with the search's name) is
 * kept up to date as the reader types, so choosing a filter keeps the search typed. If the
 * filtered address cannot be fetched, the browser goes to it instead.
 *
 * A filter of radios applies as one is chosen, so the button that sends it without script
 * (marked `data-filters-apply`) is hidden. After each swap the root announces `filters:updated`,
 * so a module on the page can prepare the parts that came back.
 */

const pause = 300

/** The filtered address a form gives, leaving out empty values. */
export function addressFor(form, submitter) {
  const address = new URL(form.action, document.baseURI)
  const values = new URLSearchParams()
  for (const [name, value] of new FormData(form, submitter)) {
    if (value !== '') values.append(name, value)
  }
  address.search = values.toString()
  return address
}

/** Puts the parts of the page that came back in place of this page's. */
function swap(root, next) {
  const focused = document.activeElement
  const focusKey = root.contains(focused)
    ? focused.closest('[data-filters-key]')?.dataset.filtersKey
    : undefined

  for (const region of root.querySelectorAll('[data-filters-region]')) {
    const name = CSS.escape(region.dataset.filtersRegion)
    const replacement = next.querySelector(`[data-filters-region="${name}"]`)
    if (replacement) region.replaceWith(replacement)
  }

  const status = root.querySelector('[data-filters-status]')
  const nextStatus = next.querySelector('[data-filters-status]')
  if (status && nextStatus) status.textContent = nextStatus.textContent

  if (focusKey !== undefined && !root.contains(focused)) {
    root
      .querySelector(`[data-filters-key="${CSS.escape(focusKey)}"]`)
      ?.focus({ preventScroll: true })
  }

  hideApplyButtons(root)
  root.dispatchEvent(new CustomEvent('filters:updated', { bubbles: true }))
}

function hideApplyButtons(root) {
  for (const button of root.querySelectorAll('[data-filters-apply]')) {
    button.hidden = true
  }
}

export function filters(root) {
  let request
  let timer

  async function show(address) {
    clearTimeout(timer)
    request?.abort()
    const current = new AbortController()
    request = current

    try {
      const response = await fetch(address, {
        headers: { Accept: 'text/html' },
        signal: current.signal
      })
      if (!response.ok) {
        throw new Error(`The filtered page answered ${response.status}`)
      }
      const next = new DOMParser().parseFromString(
        await response.text(),
        'text/html'
      )
      swap(root, next)
      history.replaceState(history.state, '', address)
    } catch {
      if (current.signal.aborted) return
      window.location.assign(address)
    }
  }

  hideApplyButtons(root)

  root.addEventListener('change', (event) => {
    const field = event.target
    if (field.type !== 'radio' || field.form?.method !== 'get') return
    show(addressFor(field.form))
  })

  root.addEventListener('submit', (event) => {
    const form = event.target
    if (form.method !== 'get') return
    event.preventDefault()
    show(addressFor(form, event.submitter))
  })

  root.addEventListener('input', (event) => {
    const field = event.target
    if (field.type !== 'search' || !field.form) return

    // Other forms carry the search, so a filter chosen next keeps it
    for (const carried of root.querySelectorAll(
      `input[type="hidden"][name="${CSS.escape(field.name)}"]`
    )) {
      carried.value = field.value
      carried.disabled = field.value === ''
    }

    clearTimeout(timer)
    timer = setTimeout(() => show(addressFor(field.form)), pause)
  })
}
