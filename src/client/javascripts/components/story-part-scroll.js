// Today's key, so a reader's place carries over from today's site (spec 003 research R10)
export const KEY = 'story-part:scroll-y'

/**
 * Moving between the parts of a story loads a new page. This keeps the reader at the same place
 * rather than jumping to the top, so the poster does not shift. Stored per tab; without storage
 * the next part opens at the top.
 */
export function storyPartScroll(main) {
  let saved = null
  try {
    saved = window.sessionStorage.getItem(KEY)
    window.sessionStorage.removeItem(KEY)
  } catch {
    // Storage blocked: open at the top as usual
  }
  const y = Number(saved)
  if (saved && Number.isFinite(y) && y > 0) {
    // Arriving on a new part lands at once, even where the page scrolls smoothly
    const land = () => window.scrollTo({ top: y, behavior: 'instant' })
    land()
    // Land again once the poster has been scaled and images have loaded
    window.requestAnimationFrame(land)
    if (document.readyState !== 'complete') {
      window.addEventListener('load', land, { once: true })
    }
  }

  main.addEventListener('click', (event) => {
    const link = event.target.closest('.story-pager a')
    if (!link || link.getAttribute('aria-current') === 'page') {
      return
    }
    try {
      window.sessionStorage.setItem(KEY, String(Math.round(window.scrollY)))
    } catch {
      // Storage blocked: the next part opens at the top
    }
  })
}
