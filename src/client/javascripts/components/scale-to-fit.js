/**
 * A fixed-size composition, laid out in px, shown at whatever width its box allows: scaled down
 * with a transform, never up. Its design width is the stylesheet's --fit-w for the box. It sets
 * --fit-scale on the box; without JavaScript the composition shows at its design size, and the box
 * hides what overflows.
 */
export function scaleToFit(box) {
  const width = parseFloat(
    window.getComputedStyle(box).getPropertyValue('--fit-w')
  )
  let lastWidth = -1
  let request = 0

  function fit() {
    const available = box.clientWidth
    if (available === lastWidth) {
      return
    }
    lastWidth = available
    box.style.setProperty(
      '--fit-scale',
      String(Math.min(1, Math.floor((available / width) * 1000) / 1000))
    )
  }

  // Only a change of width counts, applied on the next frame, so a new height cannot loop the
  // observer
  function scheduleFit() {
    window.cancelAnimationFrame(request)
    request = window.requestAnimationFrame(fit)
  }

  if (!Number.isFinite(width) || width <= 0) {
    return
  }
  fit()
  new window.ResizeObserver(scheduleFit).observe(box)
}
