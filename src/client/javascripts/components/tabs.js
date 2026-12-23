/**
 * Tabs: choosing a tab shows its panel, and the parts of the page that go with it, marked
 * `data-tab-panel` with the panel's id, and hides the others. The page arrives with the first
 * tab chosen; without JavaScript every panel is shown, one after another.
 *
 * Only the chosen tab is in the tab order. Left and Right move to the previous and next tab,
 * wrapping round, and Home and End to the first and last, choosing the tab they reach, as today.
 */
const moves = {
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  ArrowRight: (index, count) => (index + 1) % count,
  Home: () => 0,
  End: (_index, count) => count - 1
}

export function tabs(tablist) {
  const tabButtons = [...tablist.querySelectorAll('[role="tab"]')]
  const partsOf = (tab) => {
    const id = tab.getAttribute('aria-controls')
    return [
      document.getElementById(id),
      ...document.querySelectorAll(`[data-tab-panel="${CSS.escape(id)}"]`)
    ].filter(Boolean)
  }

  function choose(chosen) {
    for (const tab of tabButtons) {
      const selected = tab === chosen
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
      tab.classList.toggle('is-active', selected)
      for (const part of partsOf(tab)) {
        part.hidden = !selected
      }
    }
  }

  for (const tab of tabButtons) {
    tab.addEventListener('click', () => choose(tab))
  }

  tablist.addEventListener('keydown', (event) => {
    const move = moves[event.key]
    const index = tabButtons.indexOf(event.target)
    if (!move || index === -1) {
      return
    }
    event.preventDefault()
    const next = tabButtons[move(index, tabButtons.length)]
    next.focus()
    choose(next)
  })
}
