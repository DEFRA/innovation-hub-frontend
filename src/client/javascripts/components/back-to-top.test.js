// @vitest-environment jsdom
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { backToTop } from './back-to-top.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

let frames

// jsdom does not scroll, paint or read media queries, so the tests stand in for them
beforeEach(() => {
  frames = []
  window.scrollY = 0
  window.innerHeight = 1000
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
    frames.push(frame)
  )
  window.scrollTo = vi.fn()
  reducedMotion(false)
})

function reducedMotion(matches) {
  window.matchMedia = vi.fn(() => ({ matches }))
}

function scrollTo(y) {
  window.scrollY = y
  window.dispatchEvent(new Event('scroll'))
  frames.splice(0).forEach((frame) => frame())
}

function renderButton() {
  document.body.innerHTML =
    '<main id="main-content" tabindex="-1"></main>' +
    nunjucksEnvironment.renderString(
      '{% from "back-to-top/macro.njk" import appBackToTop %}{{ appBackToTop({ label: "Made-up back to top" }) }}'
    )
  const button = document.querySelector('button')
  backToTop(button)
  return button
}

const shown = (button) => ({
  visible: button.classList.contains('is-visible'),
  tabIndex: button.tabIndex,
  hidden: button.getAttribute('aria-hidden')
})

describe('#backToTop', () => {
  test('starts hidden and out of the tab order', () => {
    expect(shown(renderButton())).toEqual({
      visible: false,
      tabIndex: -1,
      hidden: 'true'
    })
  })

  test('appears after 0.8 of a screen, and goes again above it', () => {
    const button = renderButton()

    scrollTo(800)
    expect(shown(button).visible).toBe(false)

    scrollTo(801)
    expect(shown(button)).toEqual({
      visible: true,
      tabIndex: 0,
      hidden: 'false'
    })

    scrollTo(100)
    expect(shown(button).visible).toBe(false)
  })

  test('shows at once on a page opened part way down', () => {
    window.scrollY = 2000

    expect(shown(renderButton()).visible).toBe(true)
  })

  test('scrolls smoothly to the top and focuses main', () => {
    const button = renderButton()
    scrollTo(2000)

    button.click()

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(document.activeElement).toBe(document.querySelector('main'))
  })

  test('jumps to the top when the reader has asked for less motion', () => {
    reducedMotion(true)
    const button = renderButton()

    button.click()

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: 'instant'
    })
  })
})
