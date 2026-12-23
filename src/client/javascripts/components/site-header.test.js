// @vitest-environment jsdom
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { siteHeader } from './site-header.js'

// The real header markup, with made-up copy
function renderHeader({ hideOnScroll = false } = {}) {
  document.body.innerHTML = nunjucksEnvironment.renderString(
    '{% from "curated-header/macro.njk" import appCuratedHeader %}{{ appCuratedHeader(params) }}',
    {
      params: {
        hideOnScroll,
        site: {
          text: {
            headerWordmark: 'Made-up hub',
            headerHomeLabel: 'Made-up hub home',
            menuButtonText: 'Made-up menu',
            menuButtonCloseText: 'Made-up close',
            navLabel: 'Made-up areas',
            navStoriesLinkText: 'Made-up stories',
            navInvestmentLinkText: 'How it was made up'
          },
          navigation: [{ key: 'first', number: '01', label: 'The first' }]
        }
      }
    }
  )
  const header = document.querySelector('header')
  siteHeader(header)
  return {
    header,
    button: header.querySelector('button'),
    nav: header.querySelector('nav')
  }
}

// Each test starts a header of its own, so remove the listeners it added to the shared window and
// document when it ends
let added

beforeEach(() => {
  added = []
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target)
    vi.spyOn(target, 'addEventListener').mockImplementation((...args) => {
      added.push([target, ...args])
      add(...args)
    })
  }
})

afterEach(() => {
  vi.restoreAllMocks()
  for (const [target, ...args] of added) {
    target.removeEventListener(...args)
  }
})

const pressEscape = () =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

describe('#siteHeader menu', () => {
  test('opens and closes the area links, saying so to assistive technology', () => {
    const { button, nav } = renderHeader()

    button.click()

    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(nav.dataset.open).toBe('true')
    expect(button.textContent.trim()).toBe('Made-up close')
    expect(button.querySelector('path').getAttribute('d')).toBe(
      'M4 4l12 12M16 4L4 16'
    )

    button.click()

    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(nav.dataset.open).toBe('false')
    expect(button.textContent.trim()).toBe('Made-up menu')
    expect(button.querySelector('path').getAttribute('d')).toBe(
      'M3 5h14M3 10h14M3 15h14'
    )
  })

  test('closes on Escape and returns focus to the button', () => {
    const { button, nav } = renderHeader()
    button.click()
    nav.querySelector('a').focus()

    pressEscape()

    expect(nav.dataset.open).toBe('false')
    expect(document.activeElement).toBe(button)
  })

  test('leaves focus alone on Escape when the menu is closed', () => {
    const { nav } = renderHeader()
    const link = nav.querySelector('a')
    link.focus()

    pressEscape()

    expect(document.activeElement).toBe(link)
  })

  test('closes when a link is followed', () => {
    const { button, nav } = renderHeader()
    button.click()

    nav
      .querySelector('a span')
      .dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(button.getAttribute('aria-expanded')).toBe('false')
  })
})

describe('#siteHeader hiding on scroll', () => {
  let frames

  // jsdom does not scroll or paint, so the tests move the page and run each frame
  function scrollTo(y) {
    window.scrollY = y
    window.dispatchEvent(new Event('scroll'))
    frames.splice(0).forEach((frame) => frame())
  }

  beforeEach(() => {
    frames = []
    window.scrollY = 0
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
      frames.push(frame)
    )
  })

  const hidden = (header) => header.classList.contains('is-hidden')

  test('slides away while reading down, and back on scrolling up', () => {
    const { header } = renderHeader({ hideOnScroll: true })

    scrollTo(100)
    expect(hidden(header)).toBe(true)

    scrollTo(50)
    expect(hidden(header)).toBe(false)
  })

  test('ignores movement under 10 pixels', () => {
    const { header } = renderHeader({ hideOnScroll: true })

    scrollTo(100)
    scrollTo(91)
    expect(hidden(header)).toBe(true)

    scrollTo(90)
    expect(hidden(header)).toBe(false)
  })

  test('always shows within 16 pixels of the top', () => {
    const { header } = renderHeader({ hideOnScroll: true })

    scrollTo(100)
    scrollTo(16)

    expect(hidden(header)).toBe(false)
  })

  test('checks once a frame, however many scroll events come', () => {
    renderHeader({ hideOnScroll: true })

    window.scrollY = 100
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))

    expect(frames).toHaveLength(1)
  })

  test('never hides while the menu is open', () => {
    const { header, button } = renderHeader({ hideOnScroll: true })
    button.click()

    scrollTo(100)
    expect(hidden(header)).toBe(false)

    button.click()
    expect(hidden(header)).toBe(true)
  })

  test('stays put on pages that do not ask for it', () => {
    const { header } = renderHeader()

    scrollTo(100)

    expect(hidden(header)).toBe(false)
    expect(window.requestAnimationFrame).not.toHaveBeenCalled()
  })
})
