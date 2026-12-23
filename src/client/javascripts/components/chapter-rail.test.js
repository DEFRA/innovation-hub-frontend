// @vitest-environment jsdom
import { chapterRail } from './chapter-rail.js'

let observe, options

// jsdom does not lay out or observe what is on screen, so the tests stand in for it
beforeEach(() => {
  window.IntersectionObserver = class {
    constructor(callback, observerOptions) {
      observe = callback
      options = observerOptions
      this.observed = []
    }

    observe(element) {
      this.observed.push(element)
    }
  }
  document.body.innerHTML = `
    <nav class="inv-rail" data-position-text="· {{chapterNumber}} of {{chapterCount}}">
      <p class="inv-rail-label">Contents</p>
      <ol>
        <li><a href="#one">01 One</a></li>
        <li><a href="#two">02 Two</a></li>
      </ol>
    </nav>
    <section id="one"></section>
    <section id="two"></section>`
})

const rail = () => document.querySelector('.inv-rail')
const entry = (id, top, isIntersecting = true) => ({
  target: document.getElementById(id),
  isIntersecting,
  boundingClientRect: { top }
})

test('marks nothing until a chapter reaches the upper third of the screen', () => {
  chapterRail(rail())

  expect(options).toEqual({ rootMargin: '-20% 0px -65% 0px' })
  expect(document.querySelector('[aria-current]')).toBeNull()
  expect(rail().querySelector('.inv-rail-label').textContent).toBe('Contents')
})

test('marks the highest chapter in view as the current one, and where it is', () => {
  chapterRail(rail())

  observe([entry('two', 200), entry('one', 100)])

  expect(
    document.querySelector('a[href="#one"]').getAttribute('aria-current')
  ).toBe('location')
  expect(
    document.querySelector('a[href="#two"]').hasAttribute('aria-current')
  ).toBe(false)
  const label = rail().querySelector('.inv-rail-label')
  expect(label.textContent).toBe('Contents · 1 of 2')
  expect(label.querySelector('span').getAttribute('aria-hidden')).toBe('true')
})

test('moves the mark as the reader moves on, and ignores chapters leaving the band', () => {
  chapterRail(rail())
  observe([entry('one', 100)])

  observe([entry('one', -400, false), entry('two', 150)])

  expect(
    document.querySelector('a[href="#one"]').hasAttribute('aria-current')
  ).toBe(false)
  expect(
    document.querySelector('a[href="#two"]').getAttribute('aria-current')
  ).toBe('location')
  expect(rail().querySelector('.inv-rail-label').textContent).toBe(
    'Contents · 2 of 2'
  )
})
