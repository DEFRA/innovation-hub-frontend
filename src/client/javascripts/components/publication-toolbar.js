/**
 * The publication's toolbar. Without script, its area buttons submit a GET form and the server
 * leaves out the other sheets. This module makes the choice in place instead: it marks the
 * chosen button, hides the sheets of other areas (and, for one area, the cover, introduction and
 * back cover), shows the chosen button's page count, and records the choice in the address so
 * the view can be linked to. It adds the print button, which needs script, with the words in the
 * toolbar's `data-print-text`.
 */
export function publicationToolbar(root) {
  const toolbar = root.querySelector('.pub-toolbar')
  const buttons = [...toolbar.querySelectorAll('.pub-scope button')]
  const count = toolbar.querySelector('[data-publication-count]')

  function choose(chosen) {
    const area = chosen.value
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === chosen))
    }
    for (const sheets of root.querySelectorAll('[data-area-id]')) {
      sheets.hidden = Boolean(area) && sheets.dataset.areaId !== area
    }
    for (const sheet of root.querySelectorAll('[data-pack-only]')) {
      sheet.hidden = Boolean(area)
    }
    count.textContent = chosen.dataset.countText

    const url = new URL(window.location.href)
    if (area) {
      url.searchParams.set('area', area)
    } else {
      url.searchParams.delete('area')
    }
    window.history.replaceState(null, '', url)
  }

  toolbar.addEventListener('click', (event) => {
    const button = event.target.closest('.pub-scope button')
    if (!button) return
    event.preventDefault()
    choose(button)
  })

  const print = document.createElement('button')
  print.type = 'button'
  print.className = 'pub-print'
  print.textContent = toolbar.dataset.printText
  print.addEventListener('click', () => window.print())
  toolbar.append(print)
}
