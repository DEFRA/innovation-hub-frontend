/**
 * The pipeline check's table. Each row's finding shows in the page without script; this module
 * adds each row a button that opens and closes it, and closes them all, as today. Arriving from a
 * link such as #idea-41 opens that row, so its finding shows straight away. When the filters
 * module swaps in new rows, they are prepared the same way, keeping the ones the reader had open.
 * The buttons' words are the root's `data-show-text` and `data-hide-text`.
 */
export function pipelineTable(root) {
  const { showText, hideText } = root.dataset
  const open = new Set()

  function set(button, isOpen) {
    const id = button.getAttribute('aria-controls')
    const detail = document.getElementById(id)
    button.setAttribute('aria-expanded', String(isOpen))
    button.textContent = isOpen ? hideText : showText
    detail.hidden = !isOpen
    detail.previousElementSibling.classList.toggle('is-open', isOpen)
    if (isOpen) {
      open.add(id)
    } else {
      open.delete(id)
    }
  }

  function prepare() {
    for (const detail of root.querySelectorAll('tr.pt-detail')) {
      const body = detail.previousElementSibling.querySelector('.pt-idea-body')
      if (body.querySelector('.pt-more')) continue
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'pt-more'
      button.setAttribute('aria-controls', detail.id)
      body.append(button)
      set(button, open.has(detail.id))
    }
  }

  function openFromHash() {
    const match = /^#idea-(\d+)$/.exec(window.location.hash)
    if (!match) return
    const row = document.getElementById(`idea-${match[1]}`)
    if (!row) {
      // Filtered out: show every idea, at that one
      if (window.location.search) {
        window.location.assign(window.location.pathname + window.location.hash)
      }
      return
    }
    const button = row.querySelector('.pt-more')
    if (button) set(button, true)
    window.requestAnimationFrame(() => row.scrollIntoView({ block: 'start' }))
  }

  prepare()
  openFromHash()

  root.addEventListener('click', (event) => {
    const button = event.target.closest('.pt-more')
    if (!button || !root.contains(button)) return
    set(button, button.getAttribute('aria-expanded') !== 'true')
  })
  root.addEventListener('filters:updated', prepare)
  window.addEventListener('hashchange', openFromHash)
}
