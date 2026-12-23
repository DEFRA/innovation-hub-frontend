// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { publicationToolbar } from './publication-toolbar.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

// A made-up publication as the server renders it for the whole pack
const scope = (value, text, count, pressed) =>
  `<button type="submit" form="scope"${value ? ' name="area"' : ''} value="${value}" aria-pressed="${pressed}" data-count-text="${count}">${text}</button>`

function start(url = '/publication') {
  window.history.replaceState(null, '', url)
  document.body.innerHTML = `
    <main data-module="publication-toolbar">
      <nav class="pub-toolbar" data-print-text="Print it">
        <a href="/">Back</a>
        <div class="pub-scope" role="group">
          ${scope('', 'Everything', '3 pages', true)}
          ${scope('made-up-one', '01 One', '1 page', false)}
          ${scope('made-up-two', '02 Two', '2 pages', false)}
        </div>
        <p data-publication-count>3 pages</p>
      </nav>
      <form id="scope" action="/publication" method="get"></form>
      <section id="cover" data-pack-only></section>
      <div id="one" data-area-id="made-up-one"></div>
      <div id="two" data-area-id="made-up-two"></div>
      <section id="back" data-pack-only></section>
    </main>`
  const root = document.querySelector('[data-module]')
  publicationToolbar(root)
  return root
}

const button = (text) =>
  [...document.querySelectorAll('.pub-scope button')].find(
    (element) => element.textContent === text
  )
const pressed = () =>
  [...document.querySelectorAll('.pub-scope button')]
    .filter((element) => element.getAttribute('aria-pressed') === 'true')
    .map((element) => element.textContent)
const shown = () =>
  ['cover', 'one', 'two', 'back'].filter(
    (id) => !document.getElementById(id).hidden
  )
const count = () =>
  document.querySelector('[data-publication-count]').textContent

afterEach(() => {
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

test('chooses an area in place: its sheets only, its count, and the address', () => {
  start()

  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  button('02 Two').dispatchEvent(event)

  expect(event.defaultPrevented).toBe(true)
  expect(pressed()).toEqual(['02 Two'])
  expect(shown()).toEqual(['two'])
  expect(count()).toBe('2 pages')
  expect(window.location.search).toBe('?area=made-up-two')
})

test('goes back to the whole pack, and takes the area out of the address', () => {
  start('/publication?area=made-up-one')

  button('02 Two').click()
  button('Everything').click()

  expect(pressed()).toEqual(['Everything'])
  expect(shown()).toEqual(['cover', 'one', 'two', 'back'])
  expect(count()).toBe('3 pages')
  expect(window.location.search).toBe('')
})

test('keeps the rest of the address', () => {
  start('/publication?made-up=1#made-up')

  button('01 One').click()

  expect(window.location.search).toBe('?made-up=1&area=made-up-one')
  expect(window.location.hash).toBe('#made-up')
})

test('adds the print button last, which prints the page', () => {
  vi.spyOn(window, 'print').mockImplementation(() => {})
  start()

  const print = document.querySelector('.pub-toolbar').lastElementChild

  expect(print.matches('button.pub-print[type="button"]')).toBe(true)
  expect(print.textContent).toBe('Print it')
  print.click()
  expect(window.print).toHaveBeenCalledTimes(1)
})

test('ignores clicks elsewhere in the toolbar', () => {
  start()

  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  document.querySelector('.pub-toolbar a').dispatchEvent(event)

  expect(event.defaultPrevented).toBe(false)
  expect(pressed()).toEqual(['Everything'])
})
