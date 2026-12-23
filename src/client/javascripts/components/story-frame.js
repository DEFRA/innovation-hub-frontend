// The width of the poster's canvas, in px: every poster is laid out on it from 1180px up
const posterWidth = 1280.69
const desktop = '(min-width: 1180px)'
// Past this the type gets oversized for reading, so on very wide screens the poster centres
const maxZoom = 1.5

/**
 * The frame around a person's story. From 1180px up the poster is a fixed canvas, so this scales it
 * to fill the frame's width at any screen size, keeping its composition (up to 1.5 times, beyond
 * which it centres). It sets --poster-zoom on the frame, which the stylesheet applies as a
 * transform; until it runs, or without JavaScript, the stylesheet's fixed steps apply. Below
 * 1180px the poster reads top to bottom and is not scaled.
 */
export function storyFrame(frame) {
  const query = window.matchMedia(desktop)
  let lastWidth = -1
  let request = 0

  function fit() {
    if (!query.matches) {
      frame.style.removeProperty('--poster-zoom')
      lastWidth = -1
      return
    }
    const width = frame.clientWidth
    if (width === lastWidth) {
      return
    }
    lastWidth = width
    // Round down, so the scaled canvas never spills past the frame by a fraction of a pixel
    const zoom = Math.min(
      maxZoom,
      Math.floor((width / posterWidth) * 1000) / 1000
    )
    frame.style.setProperty('--poster-zoom', String(zoom))
  }

  // Scaling the poster changes the frame's height, which would call the observer again in the
  // same frame; so only a change of width counts, and it applies on the next frame
  function scheduleFit() {
    window.cancelAnimationFrame(request)
    request = window.requestAnimationFrame(fit)
  }

  fit()
  new window.ResizeObserver(scheduleFit).observe(frame)
  query.addEventListener('change', scheduleFit)
}
