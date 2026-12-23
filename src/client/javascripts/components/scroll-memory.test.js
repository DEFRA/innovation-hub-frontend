// @vitest-environment jsdom
import {
  RESTORE_KEY,
  SCROLL_KEY,
  askToRestore,
  scrollMemory
} from './scroll-memory.js'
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
})

afterEach(() => {
  vi.restoreAllMocks()
})

function scrollTo(y) {
  window.scrollY = y
  window.dispatchEvent(new Event('scroll'))
  frames.splice(0).forEach((frame) => frame())
}

describe('#scrollMemory', () => {
  test('keeps how far down the reader is, under today’s key', () => {
    scrollMemory()

    scrollTo(1234.4)

    expect(window.sessionStorage.getItem(SCROLL_KEY)).toBe('1234')
    expect(SCROLL_KEY).toBe('inspired-by:scroll-y')
  })

  test('saves once a frame, however many scroll events arrive', () => {
    scrollMemory()

    window.scrollY = 10
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))

    expect(frames).toHaveLength(1)
  })

  test('saves as the reader leaves the page', () => {
    scrollMemory()

    window.scrollY = 500
    window.dispatchEvent(new Event('pagehide'))

    expect(window.sessionStorage.getItem(SCROLL_KEY)).toBe('500')
  })

  test('opens at the top on an ordinary visit', () => {
    window.sessionStorage.setItem(SCROLL_KEY, '800')

    scrollMemory()

    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  test('lands at once where the reader was, when a story asked to return there, and only once', () => {
    window.sessionStorage.setItem(SCROLL_KEY, '800')
    askToRestore()
    expect(window.sessionStorage.getItem(RESTORE_KEY)).toBe('1')

    scrollMemory()

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 800,
      behavior: 'instant'
    })
    expect(window.sessionStorage.getItem(RESTORE_KEY)).toBeNull()
  })

  test('works without storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage is blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage is blocked')
    })

    expect(() => {
      askToRestore()
      scrollMemory()
      scrollTo(100)
    }).not.toThrow()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })
})
