import { prefersReducedMotion } from '../helpers/reduced-motion.js'

// Show the button once the reader is about a screen down the page
const showAfter = 0.8

/**
 * The floating "back to top" button. It appears once the reader is down the page, scrolls to the
 * top smoothly unless they have asked for less motion, and moves focus to the start of main.
 */
export function backToTop(button) {
  let ticking = false

  function update() {
    ticking = false
    const visible = window.scrollY > window.innerHeight * showAfter
    button.classList.toggle('is-visible', visible)
    button.tabIndex = visible ? 0 : -1
    button.setAttribute('aria-hidden', String(!visible))
  }

  update()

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

  button.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'instant' : 'smooth'
    })
    document.querySelector('main')?.focus({ preventScroll: true })
  })
}
