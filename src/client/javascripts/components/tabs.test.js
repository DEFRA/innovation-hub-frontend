// @vitest-environment jsdom
import { tabs } from './tabs.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

// Three made-up tabs as the example macro gives them: the first chosen, each panel with a part
// elsewhere in the page that goes with it
function render() {
  const keys = ['one', 'two', 'three']
  document.body.innerHTML = `
    <div role="tablist" data-module="tabs">
      ${keys
        .map(
          (key, index) =>
            `<button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}"${index === 0 ? ' class="is-active"' : ''}>${key}</button>`
        )
        .join('')}
    </div>
    ${keys
      .map(
        (key, index) =>
          `<figure data-tab-panel="panel-${key}"${index ? ' hidden' : ''}></figure>` +
          `<div id="panel-${key}" role="tabpanel" aria-labelledby="tab-${key}"${index ? ' hidden' : ''}></div>`
      )
      .join('')}`
  const tablist = document.querySelector('[role=tablist]')
  tabs(tablist)
  return [...tablist.querySelectorAll('[role=tab]')]
}

// Which tab is chosen, and what is shown, each by its key
function state() {
  const keyOf = (element) =>
    element.id?.split('-')[1] ?? element.dataset.tabPanel.split('-')[1]
  return {
    selected: [...document.querySelectorAll('[aria-selected=true]')].map(keyOf),
    active: [...document.querySelectorAll('.is-active')].map(keyOf),
    tabbable: [...document.querySelectorAll('[role=tab][tabindex="0"]')].map(
      keyOf
    ),
    panels: [...document.querySelectorAll('[role=tabpanel]:not([hidden])')].map(
      keyOf
    ),
    parts: [...document.querySelectorAll('[data-tab-panel]:not([hidden])')].map(
      keyOf
    )
  }
}

const chosen = (key) => ({
  selected: [key],
  active: [key],
  tabbable: [key],
  panels: [key],
  parts: [key]
})

const press = (tab, key) =>
  tab.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  )

describe('the tabs', () => {
  test('show the chosen tab’s panel and its parts, and hide the others', () => {
    const [, two] = render()

    two.click()

    expect(state()).toEqual(chosen('two'))
  })

  test.each([
    ['one', 'ArrowRight', 'two'],
    ['three', 'ArrowRight', 'one'],
    ['one', 'ArrowLeft', 'three'],
    ['two', 'ArrowLeft', 'one'],
    ['two', 'Home', 'one'],
    ['one', 'End', 'three']
  ])('from %s, %s chooses %s and moves focus to it', (from, key, to) => {
    const tabButtons = render()
    const start = tabButtons.find((tab) => tab.textContent === from)
    start.click()
    start.focus()

    const pressed = press(start, key)

    expect(document.activeElement.textContent).toBe(to)
    expect(state()).toEqual(chosen(to))
    expect(pressed).toBe(false)
  })

  test('leave other keys to the browser', () => {
    const [one] = render()

    expect(press(one, 'Tab')).toBe(true)
    expect(press(one, 'ArrowDown')).toBe(true)
    expect(state()).toEqual(chosen('one'))
  })
})
