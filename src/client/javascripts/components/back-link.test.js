// @vitest-environment jsdom
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { backLink } from './back-link.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

function renderLink() {
  document.body.innerHTML = nunjucksEnvironment.renderString(
    '{% from "back-link/macro.njk" import appBackLink %}{{ appBackLink({ href: "/made-up-parent", text: "Made-up back" }) }}'
  )
  const link = document.querySelector('a')
  backLink(link)
  return link
}

function click(link) {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  link.dispatchEvent(event)
  return event
}

describe('#backLink', () => {
  test('renders a link to the page’s parent, for readers without JavaScript', () => {
    const link = renderLink()

    expect(link.getAttribute('href')).toBe('/made-up-parent')
    expect(link.textContent).toBe('Made-up back')
    expect(link.className).toBe('curated-back-link')
  })

  test('goes back in history when there is a previous page', () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(2)
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})

    const event = click(renderLink())

    expect(event.defaultPrevented).toBe(true)
    expect(back).toHaveBeenCalledTimes(1)
  })

  test('follows its link when the page was opened on its own', () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(1)
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})

    const event = click(renderLink())

    expect(event.defaultPrevented).toBe(false)
    expect(back).not.toHaveBeenCalled()
  })
})
