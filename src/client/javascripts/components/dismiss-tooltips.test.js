// @vitest-environment jsdom
import { dismissTooltips } from './dismiss-tooltips.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

const dismissed = () =>
  document.documentElement.classList.contains('tips-dismissed')

const press = (key) =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key }))

describe('#dismissTooltips', () => {
  beforeEach(() => {
    document.documentElement.classList.remove('tips-dismissed')
    dismissTooltips(document.body)
  })

  test('hides the tooltips on Escape, and only on Escape', () => {
    press('Enter')
    expect(dismissed()).toBe(false)

    press('Escape')
    expect(dismissed()).toBe(true)
  })

  test.each(['pointermove', 'focusin'])('shows them again on %s', (type) => {
    press('Escape')

    document.dispatchEvent(new Event(type))

    expect(dismissed()).toBe(false)
  })
})
