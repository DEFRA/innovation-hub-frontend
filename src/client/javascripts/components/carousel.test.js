// @vitest-environment jsdom
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { carousel } from './carousel.js'
import { madeUpDiagramPages } from '#/test-helpers/content-view.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

function render() {
  document.body.innerHTML = nunjucksEnvironment.renderString(
    '{% from "delivery-passport/macro.njk" import appDeliveryPassport %}{{ appDeliveryPassport(page) }}',
    { page: madeUpDiagramPages['diagram-delivery-passport'] }
  )
  const section = document.querySelector('.dp-carousel')
  carousel(section)
  const [previous, next] = section.querySelectorAll('.dp-carousel-arrow')
  return {
    section,
    previous,
    next,
    dots: [...section.querySelectorAll('.dp-carousel-dots button')],
    viewport: section.querySelector('.dp-carousel-viewport')
  }
}

// Which slide shows, and what the controls say about it
function state() {
  const slides = [...document.querySelectorAll('.dp-slide')]
  const dots = [...document.querySelectorAll('.dp-carousel-dots button')]
  const [previous, next] = document.querySelectorAll('.dp-carousel-arrow')
  return {
    shown: slides.flatMap((slide, index) => (slide.hidden ? [] : [index + 1])),
    current: dots.flatMap((dot, index) =>
      dot.getAttribute('aria-current') === 'true' ? [index + 1] : []
    ),
    previous: !previous.disabled,
    next: !next.disabled,
    status: document.querySelector('.dp-carousel-status').textContent
  }
}

const at = (slide) => ({
  shown: [slide],
  current: [slide],
  previous: slide > 1,
  next: slide < 7,
  status: `Made-up screen ${slide} of 7`
})

const press = (element, key) =>
  element.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  )

// jsdom has no PointerEvent: a mouse event carrying the pointer's type stands in for it
function pointer(element, type, clientX, pointerType = 'touch') {
  const event = new MouseEvent(type, { clientX, bubbles: true })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  element.dispatchEvent(event)
}

const swipe = (viewport, from, to, pointerType) => {
  pointer(viewport, 'pointerdown', from, pointerType)
  pointer(viewport, 'pointerup', to, pointerType)
}

describe('the carousel', () => {
  test('moves with its arrows, and stops at the first and last slides', () => {
    const { previous, next } = render()

    expect(state()).toEqual(at(1))
    next.click()
    expect(state()).toEqual(at(2))
    previous.click()
    expect(state()).toEqual(at(1))

    for (let step = 0; step < 8; step++) {
      next.click()
    }
    expect(state()).toEqual(at(7))
  })

  test('goes to any slide by its dot', () => {
    const { dots } = render()

    dots[4].click()

    expect(state()).toEqual(at(5))
  })

  test('moves with Left and Right while focus is on any of its controls', () => {
    const { dots, next } = render()

    expect(press(next, 'ArrowRight')).toBe(false)
    expect(state()).toEqual(at(2))
    press(dots[3], 'ArrowRight')
    expect(state()).toEqual(at(3))
    press(dots[0], 'ArrowLeft')
    expect(state()).toEqual(at(2))
    expect(press(next, 'Enter')).toBe(true)
    expect(state()).toEqual(at(2))
  })

  test('moves one slide for a touch swipe of more than 48 px, and not for a mouse drag', () => {
    const { viewport } = render()

    swipe(viewport, 200, 151)
    expect(state()).toEqual(at(2))
    swipe(viewport, 100, 152)
    expect(state()).toEqual(at(1))
    swipe(viewport, 200, 152)
    expect(state()).toEqual(at(1))
    swipe(viewport, 200, 100, 'mouse')
    expect(state()).toEqual(at(1))
  })
})
