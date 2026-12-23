// @vitest-environment jsdom
import {
  onReducedMotionChange,
  prefersReducedMotion
} from './reduced-motion.js'

// jsdom has no media queries, so a test stands in for the reader's setting
function stubSetting(matches) {
  const list = new EventTarget()
  list.matches = matches
  window.matchMedia = vi.fn(() => list)
  return list
}

function change(list, matches) {
  const event = new Event('change')
  event.matches = matches
  list.dispatchEvent(event)
}

describe('#prefersReducedMotion', () => {
  test.each([true, false])('reads the reader’s setting: %s', (matches) => {
    stubSetting(matches)

    expect(prefersReducedMotion()).toBe(matches)
    expect(window.matchMedia).toHaveBeenCalledWith(
      '(prefers-reduced-motion: reduce)'
    )
  })
})

describe('#onReducedMotionChange', () => {
  test('tells the module each time the reader changes the setting, until it stops listening', () => {
    const list = stubSetting(false)
    const callback = vi.fn()

    const stop = onReducedMotionChange(callback)
    change(list, true)
    change(list, false)
    stop()
    change(list, true)

    expect(callback.mock.calls).toEqual([[true], [false]])
  })
})
