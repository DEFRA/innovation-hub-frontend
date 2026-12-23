// The menu button's icon: three bars while the menu is closed, a cross while it is open
const barsIcon = 'M3 5h14M3 10h14M3 15h14'
const crossIcon = 'M4 4l12 12M16 4L4 16'

// Always show the header this close to the top of the page
const topRevealPx = 16

// Ignore small scroll jitter in either direction
const directionDeltaPx = 10

/**
 * The curated header. On narrow screens its button opens and closes the area links: Escape closes
 * them and returns focus to the button, and following a link closes them. A header with
 * `hides-on-scroll` slides away while the reader scrolls down and comes back when they scroll up
 * or reach the top, but never while its menu is open.
 */
export function siteHeader(header) {
  const button = header.querySelector('.mobile-menu-toggle')
  const nav = header.querySelector('nav')
  const icon = button.querySelector('path')
  const label = button.lastChild

  let menuOpen = false
  let scrolledAway = false

  function show() {
    button.setAttribute('aria-expanded', String(menuOpen))
    nav.dataset.open = String(menuOpen)
    icon.setAttribute('d', menuOpen ? crossIcon : barsIcon)
    label.nodeValue = menuOpen
      ? button.dataset.openText
      : button.dataset.closedText
    header.classList.toggle('is-hidden', scrolledAway && !menuOpen)
  }

  function setMenu(open) {
    menuOpen = open
    show()
  }

  button.addEventListener('click', () => setMenu(!menuOpen))

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      setMenu(false)
    }
  })

  document.addEventListener('keydown', (event) => {
    if (menuOpen && event.key === 'Escape') {
      setMenu(false)
      button.focus()
    }
  })

  if (header.classList.contains('hides-on-scroll')) {
    hideOnScroll((away) => {
      scrolledAway = away
      show()
    })
  }
}

// Tells `onChange` whether the reader is scrolling down the page, once a frame at most
function hideOnScroll(onChange) {
  let lastY = Math.max(0, window.scrollY)
  let away = false
  let ticking = false

  function apply(next) {
    if (away !== next) {
      away = next
      onChange(away)
    }
  }

  function update() {
    ticking = false
    const y = Math.max(0, window.scrollY)

    if (y <= topRevealPx) {
      apply(false)
      lastY = y
      return
    }

    const delta = y - lastY

    if (Math.abs(delta) < directionDeltaPx) {
      return
    }

    apply(delta > 0)
    lastY = y
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true
        window.requestAnimationFrame(update)
      }
    },
    { passive: true }
  )
}
