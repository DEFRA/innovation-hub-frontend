/**
 * WCAG 1.4.13: content that appears on hover or focus must be dismissible without moving the
 * pointer or focus. Escape hides every hover tooltip until the pointer moves or focus changes.
 */
export function dismissTooltips() {
  const root = document.documentElement

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      root.classList.add('tips-dismissed')
    }
  })

  const restore = () => root.classList.remove('tips-dismissed')
  document.addEventListener('pointermove', restore)
  document.addEventListener('focusin', restore)
}
