/**
 * A carousel of slides, one shown at a time: the arrows move to the previous and next, the dots
 * to any, and Left and Right do the same while focus is on any of its controls. On a touch
 * screen, a sideways swipe of more than 48 px moves one slide. It stops at the first and last
 * slides, and its status, a live region, says which slide is showing.
 */
const swipeDistance = 48

export function carousel(section) {
  const slides = [...section.querySelectorAll('.dp-slide')]
  const [previous, next] = section.querySelectorAll('.dp-carousel-arrow')
  const dots = [...section.querySelectorAll('.dp-carousel-dots button')]
  const controls = section.querySelector('.dp-carousel-controls')
  const viewport = section.querySelector('.dp-carousel-viewport')
  const status = section.querySelector('.dp-carousel-status')
  const last = slides.length - 1
  let index = 0
  let swipeStart = null

  function go(to) {
    index = Math.max(0, Math.min(last, to))
    slides.forEach((slide, slideIndex) => {
      slide.hidden = slideIndex !== index
    })
    dots.forEach((dot, dotIndex) => {
      if (dotIndex === index) {
        dot.setAttribute('aria-current', 'true')
      } else {
        dot.removeAttribute('aria-current')
      }
    })
    previous.disabled = index === 0
    next.disabled = index === last
    status.textContent = status.dataset.status
      .replaceAll('{{slideNumber}}', String(index + 1))
      .replaceAll('{{slideCount}}', String(slides.length))
  }

  previous.addEventListener('click', () => go(index - 1))
  next.addEventListener('click', () => go(index + 1))
  dots.forEach((dot, dotIndex) => {
    dot.addEventListener('click', () => go(dotIndex))
  })

  controls.addEventListener('keydown', (event) => {
    if (event.target.tagName !== 'BUTTON') {
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go(index - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      go(index + 1)
    }
  })

  viewport.addEventListener('pointerdown', (event) => {
    swipeStart = event.pointerType === 'touch' ? event.clientX : null
  })
  viewport.addEventListener('pointerup', (event) => {
    if (swipeStart === null) {
      return
    }
    const distance = event.clientX - swipeStart
    swipeStart = null
    if (Math.abs(distance) > swipeDistance) {
      go(index + (distance < 0 ? 1 : -1))
    }
  })
}
