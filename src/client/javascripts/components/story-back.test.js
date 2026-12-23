// @vitest-environment jsdom
import { RESTORE_KEY } from './scroll-memory.js'
import { storyBack } from './story-back.js'

beforeEach(() => {
  window.sessionStorage.clear()
})

test('asks the stories page to return the reader to their place, and still follows the link', () => {
  document.body.innerHTML = '<a href="/inspired-by">Made-up back</a>'
  const link = document.querySelector('a')
  storyBack(link)

  const click = new MouseEvent('click', { bubbles: true, cancelable: true })
  link.dispatchEvent(click)

  expect(window.sessionStorage.getItem(RESTORE_KEY)).toBe('1')
  expect(click.defaultPrevented).toBe(false)
})
