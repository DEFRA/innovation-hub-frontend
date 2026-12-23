// @vitest-environment jsdom
import { KEY, storyPartScroll } from './story-part-scroll.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

let frames

// jsdom does not scroll or paint, so the tests stand in for them
beforeEach(() => {
  frames = []
  window.sessionStorage.clear()
  window.scrollY = 0
  window.scrollTo = vi.fn()
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
    frames.push(frame)
  )
  document.body.innerHTML = `
    <main>
      <nav class="story-pager">
        <a href="/inspired-by/made-up">1</a>
        <a href="/inspired-by/made-up/2" aria-current="page">2</a>
      </nav>
      <a class="elsewhere" href="/">Made-up link</a>
    </main>`
})

afterEach(() => {
  vi.restoreAllMocks()
})

const main = () => document.querySelector('main')
const click = (selector) =>
  document
    .querySelector(selector)
    .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

test('remembers the reader’s place when they choose another part, under today’s key', () => {
  storyPartScroll(main())
  window.scrollY = 640.6

  click('.story-pager a[href="/inspired-by/made-up"]')

  expect(window.sessionStorage.getItem(KEY)).toBe('641')
  expect(KEY).toBe('story-part:scroll-y')
})

test('remembers nothing for the part already shown, or for any other link', () => {
  storyPartScroll(main())
  window.scrollY = 300

  click('[aria-current="page"]')
  click('.elsewhere')

  expect(window.sessionStorage.getItem(KEY)).toBeNull()
})

test('lands at once on the new part where the reader was, again after a frame, and only once', () => {
  window.sessionStorage.setItem(KEY, '641')

  storyPartScroll(main())

  expect(window.scrollTo).toHaveBeenCalledWith({
    top: 641,
    behavior: 'instant'
  })
  frames.splice(0).forEach((frame) => frame())
  expect(window.scrollTo).toHaveBeenCalledTimes(2)
  expect(window.sessionStorage.getItem(KEY)).toBeNull()
})

test('opens at the top with nothing remembered, or without storage', () => {
  storyPartScroll(main())
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Storage is blocked')
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Storage is blocked')
  })
  storyPartScroll(main())

  expect(() => click('.story-pager a')).not.toThrow()
  expect(window.scrollTo).not.toHaveBeenCalled()
})
