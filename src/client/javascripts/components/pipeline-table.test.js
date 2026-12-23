// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { pipelineTable } from './pipeline-table.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

// A made-up table as the server renders it: every finding shown
const row = (id) => `
  <tr id="idea-${id}"><td><div class="pt-idea-body"><a href="/made-up">Made-up ${id}</a></div></td></tr>
  <tr id="idea-${id}-detail" class="pt-detail"><td>Made-up finding ${id}</td></tr>`
const table = (ids) =>
  `<table data-filters-region="areas"><tbody>${ids.map(row).join('')}</tbody></table>`

function start(ids = [1, 2]) {
  document.body.innerHTML = `<div data-module="pipeline-table" data-show-text="Show it" data-hide-text="Hide it">${table(ids)}</div>`
  const root = document.querySelector('[data-module]')
  pipelineTable(root)
  return root
}

const button = (id) => document.querySelector(`#idea-${id} .pt-more`)
const detail = (id) => document.getElementById(`idea-${id}-detail`)

beforeEach(() => {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
    frame()
  )
  window.HTMLElement.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

test('adds each row a button and closes its finding', () => {
  start()

  expect(button(1).getAttribute('aria-controls')).toBe('idea-1-detail')
  expect(button(1).getAttribute('aria-expanded')).toBe('false')
  expect(button(1).textContent).toBe('Show it')
  expect(detail(1).hidden).toBe(true)
  expect(detail(2).hidden).toBe(true)
})

test('opens and closes a row’s finding with its button', () => {
  start()

  button(1).click()

  expect(button(1).getAttribute('aria-expanded')).toBe('true')
  expect(button(1).textContent).toBe('Hide it')
  expect(detail(1).hidden).toBe(false)
  expect(document.getElementById('idea-1').classList).toContain('is-open')
  expect(detail(2).hidden).toBe(true)

  button(1).click()

  expect(detail(1).hidden).toBe(true)
  expect(document.getElementById('idea-1').classList).not.toContain('is-open')
})

test('opens the row a link such as #idea-2 points at', () => {
  window.history.replaceState(null, '', '/#idea-2')

  start()

  expect(detail(2).hidden).toBe(false)
  expect(detail(1).hidden).toBe(true)
  expect(document.getElementById('idea-2').scrollIntoView).toHaveBeenCalled()
})

test('prepares rows the filters swap in, keeping open the ones the reader opened', () => {
  const root = start()
  button(2).click()

  root.querySelector('table').outerHTML = table([2, 3])
  root.dispatchEvent(new CustomEvent('filters:updated', { bubbles: true }))

  expect(detail(2).hidden).toBe(false)
  expect(button(2).textContent).toBe('Hide it')
  expect(detail(3).hidden).toBe(true)
  expect(document.querySelectorAll('.pt-more')).toHaveLength(2)
})
