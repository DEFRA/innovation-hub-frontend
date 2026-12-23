// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { addressFor, filters } from './filters.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

// A made-up filtered page, as the server renders it for a colour and a search
function page({ colour = '', q = '', rows = ['Red one', 'Blue one'] } = {}) {
  const button = (key, label) =>
    `<button type="submit" data-filters-key="${key || 'all'}" ${key ? `name="colour" value="${key}"` : ''} aria-pressed="${key === colour}">${label}</button>`
  return `<main data-module="filters">
    <form id="made-up-search" action="/made-up" method="get" hidden data-filters-region="search">
      <input type="hidden" name="colour" value="${colour}" ${colour ? '' : 'disabled'}>
    </form>
    <label>Search <input type="search" name="q" form="made-up-search" value="${q}"></label>
    <form action="/made-up" method="get" role="group" data-filters-region="colours">
      <input type="hidden" name="q" value="${q}" ${q ? '' : 'disabled'}>
      ${button('', 'All')}${button('red', 'Red')}${button('blue', 'Blue')}
    </form>
    <p role="status" data-filters-status>${rows.length} shown</p>
    <ul data-filters-region="results">${rows.map((row) => `<li>${row}</li>`).join('')}</ul>
    <p data-filters-region="empty" ${rows.length ? 'hidden' : ''}>None match</p>
  </main>`
}

let answers
const fetched = () =>
  fetch.mock.calls.map(([address]) => `${address.pathname}${address.search}`)

function start(options) {
  document.body.innerHTML = page(options)
  const root = document.querySelector('main')
  filters(root)
  return root
}

const settle = () => vi.runAllTimersAsync()
const button = (key) => document.querySelector(`[data-filters-key="${key}"]`)
const searchBox = () => document.querySelector('input[type="search"]')
const rows = () =>
  [...document.querySelectorAll('li')].map((row) => row.textContent)

beforeEach(() => {
  vi.useFakeTimers()
  answers = { red: page({ colour: 'red', rows: ['Red one'] }) }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (address) => {
      const colour = address.searchParams.get('colour') ?? ''
      const q = address.searchParams.get('q') ?? ''
      const all = ['Red one', 'Blue one'].filter(
        (row) =>
          (!colour || row.toLowerCase().startsWith(colour)) &&
          row.toLowerCase().includes(q)
      )
      return new Response(page({ colour, q, rows: all }), { status: 200 })
    })
  )
  history.replaceState(null, '', '/made-up')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('choosing a filter', () => {
  test('fetches the filtered address and puts its results, status and buttons in place', async () => {
    start()
    button('red').click()
    await settle()

    expect(fetched()).toEqual(['/made-up?colour=red'])
    expect(rows()).toEqual(['Red one'])
    expect(document.querySelector('[data-filters-status]').textContent).toBe(
      '1 shown'
    )
    expect(button('red').getAttribute('aria-pressed')).toBe('true')
    expect(button('all').getAttribute('aria-pressed')).toBe('false')
    expect(location.pathname + location.search).toBe('/made-up?colour=red')
  })

  test('keeps the live status element, changing only its words', async () => {
    start()
    const status = document.querySelector('[role="status"]')
    button('blue').click()
    await settle()

    expect(document.querySelector('[role="status"]')).toBe(status)
    expect(status.textContent).toBe('1 shown')
  })

  test('keeps focus on the filter chosen, without scrolling', async () => {
    start()
    button('red').focus()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    button('red').click()
    await settle()

    expect(document.activeElement).toBe(button('red'))
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  test('shows the empty message when nothing matches', async () => {
    start()
    searchBox().value = 'green'
    searchBox().dispatchEvent(new Event('input', { bubbles: true }))
    await settle()

    expect(rows()).toEqual([])
    expect(document.querySelector('[data-filters-region="empty"]').hidden).toBe(
      false
    )
  })

  test('choosing All leaves the colour out of the address', async () => {
    start({ colour: 'red', rows: ['Red one'] })
    button('all').click()
    await settle()

    expect(fetched()).toEqual(['/made-up'])
    expect(rows()).toEqual(['Red one', 'Blue one'])
  })
})

describe('searching', () => {
  test('fetches after a pause in typing, once, with the filter chosen', async () => {
    start({ colour: 'blue', rows: ['Blue one'] })
    for (const value of ['b', 'bl', 'blu']) {
      searchBox().value = value
      searchBox().dispatchEvent(new Event('input', { bubbles: true }))
      await vi.advanceTimersByTimeAsync(100)
    }
    expect(fetch).not.toHaveBeenCalled()
    await settle()

    expect(fetched()).toEqual(['/made-up?colour=blue&q=blu'])
    expect(rows()).toEqual(['Blue one'])
    // The search box is never replaced, so the reader goes on typing in it
    expect(searchBox().value).toBe('blu')
  })

  test('a filter chosen while typing keeps the search typed', async () => {
    start()
    searchBox().value = 'one'
    searchBox().dispatchEvent(new Event('input', { bubbles: true }))
    button('red').click()
    await settle()

    expect(fetched()).toEqual(['/made-up?q=one&colour=red'])
    expect(rows()).toEqual(['Red one'])
  })

  test('submitting the search fetches it at once', async () => {
    start()
    searchBox().value = 'red'
    searchBox().form.requestSubmit()
    await vi.advanceTimersByTimeAsync(0)

    expect(fetched()).toEqual(['/made-up?q=red'])
  })

  test('a search after a filter carries the new filter, from the page that came back', async () => {
    start()
    button('red').click()
    await settle()
    searchBox().value = 'one'
    searchBox().dispatchEvent(new Event('input', { bubbles: true }))
    await settle()

    expect(fetched()).toEqual([
      '/made-up?colour=red',
      '/made-up?colour=red&q=one'
    ])
  })
})

describe('when the filtered page cannot be fetched', () => {
  test('goes to the filtered address instead', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...location, assign })
    fetch.mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
    start()
    button('red').click()
    await settle()

    expect(assign).toHaveBeenCalledWith(
      new URL('http://localhost:3000/made-up?colour=red')
    )
    expect(rows()).toEqual(['Red one', 'Blue one'])
  })

  test('drops an earlier answer when a later choice overtakes it', async () => {
    start()
    let finishFirst
    fetch.mockImplementationOnce(
      (_address, { signal }) =>
        new Promise((resolve, reject) => {
          finishFirst = () => resolve(new Response(answers.red))
          signal.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError'))
          )
        })
    )
    button('red').click()
    button('blue').click()
    await settle()
    finishFirst()
    await settle()

    expect(rows()).toEqual(['Blue one'])
  })
})

test('the address a form gives leaves out empty values and keeps the form’s own address', () => {
  start({ q: 'one' })
  const colours = document.querySelector('[data-filters-region="colours"]')
  expect(addressFor(colours, button('blue')).search).toBe('?q=one&colour=blue')
  expect(addressFor(colours, button('all')).search).toBe('?q=one')
})

describe('a filter of radios', () => {
  // A made-up rating filter, sent by its button without script
  function radios(rating = '') {
    const radio = (value, label) =>
      `<label><input type="radio" name="rating" value="${value}" data-filters-key="${value || 'all'}"${value === rating ? ' checked' : ''}>${label}</label>`
    return `<main data-module="filters">
      <form action="/made-up" method="get" data-filters-region="filter">
        ${radio('', 'All')}${radio('high', 'High')}
        <button type="submit" data-filters-apply>Apply</button>
      </form>
      <p role="status" data-filters-status>${rating || 'all'} shown</p>
    </main>`
  }

  beforeEach(() => {
    fetch.mockImplementation(
      async (address) =>
        new Response(radios(address.searchParams.get('rating') ?? ''))
    )
    document.body.innerHTML = radios()
    filters(document.querySelector('main'))
  })

  test('hides the button that sends it without script', () => {
    expect(document.querySelector('[data-filters-apply]').hidden).toBe(true)
  })

  test('applies a rating as it is chosen, and keeps the button hidden', async () => {
    const radio = document.querySelector('input[value="high"]')
    radio.checked = true
    radio.dispatchEvent(new Event('change', { bubbles: true }))
    await settle()

    expect(fetched()).toEqual(['/made-up?rating=high'])
    expect(document.querySelector('[data-filters-status]').textContent).toBe(
      'high shown'
    )
    expect(document.querySelector('[data-filters-apply]').hidden).toBe(true)
  })

  test('announces each swap, so other modules can prepare what came back', async () => {
    const updated = vi.fn()
    document.body.addEventListener('filters:updated', updated)
    const radio = document.querySelector('input[value="high"]')
    radio.checked = true
    radio.dispatchEvent(new Event('change', { bubbles: true }))
    await settle()

    expect(updated).toHaveBeenCalledTimes(1)
  })
})
