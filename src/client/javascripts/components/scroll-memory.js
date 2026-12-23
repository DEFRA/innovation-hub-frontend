// Today's keys, so a reader's place carries over from today's site (spec 003 research R10)
export const SCROLL_KEY = 'inspired-by:scroll-y'
export const RESTORE_KEY = 'inspired-by:restore'

// Storage can be blocked, in a private window for example; the page then works without it
function read(key) {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    if (value === null) {
      window.sessionStorage.removeItem(key)
    } else {
      window.sessionStorage.setItem(key, value)
    }
  } catch {
    // Without storage the stories page opens at the top
  }
}

/**
 * On a story page, the link back to the stories asks for the reader's place there, rather than
 * the top of the page.
 */
export function askToRestore() {
  write(RESTORE_KEY, '1')
}

/**
 * On the stories page: remembers how far down the reader is, per tab, and when a story's way back
 * asked for it, lands there again on arrival.
 */
export function scrollMemory() {
  if (read(RESTORE_KEY)) {
    write(RESTORE_KEY, null)
    const y = Number(read(SCROLL_KEY))
    if (Number.isFinite(y) && y > 0) {
      // A return visit lands at once, even where the page scrolls smoothly
      const land = () => window.scrollTo({ top: y, behavior: 'instant' })
      land()
      // Land again once images have loaded, in case anything above the place changed height
      if (document.readyState !== 'complete') {
        window.addEventListener('load', land, { once: true })
      }
    }
  }

  let ticking = false
  function save() {
    ticking = false
    write(SCROLL_KEY, String(Math.round(window.scrollY)))
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true
        window.requestAnimationFrame(save)
      }
    },
    { passive: true }
  )
  window.addEventListener('pagehide', save)
}
