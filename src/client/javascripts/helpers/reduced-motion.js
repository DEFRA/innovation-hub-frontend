// The reader's setting for less motion, which every moving part respects
const query = '(prefers-reduced-motion: reduce)'

/** Whether the reader has asked for less motion. */
export function prefersReducedMotion() {
  return window.matchMedia(query).matches
}

/**
 * Calls `callback` with the new setting whenever the reader changes it, so a moving part can stop
 * at once. Returns a function that stops listening.
 */
export function onReducedMotionChange(callback) {
  const list = window.matchMedia(query)
  const listener = (event) => callback(event.matches)
  list.addEventListener('change', listener)
  return () => list.removeEventListener('change', listener)
}
