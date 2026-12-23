// @vitest-environment jsdom
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { flipCard } from './flip-card.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

const text = {
  flipFrontLabel: 'The made-up experiment',
  flipBackLabel: 'The made-up question',
  flipHint: 'Why this made-up test first',
  flipTurnOverText: 'Turn over',
  flipTurnOverLabel: 'Turn over: the made-up question',
  flipTurnBackText: 'Turn back',
  flipTurnBackLabel: 'Turn back: the made-up experiment',
  makeOrBreakLabel: 'Made-up make or break',
  whyFirstLabel: 'Made-up why first',
  stopIfLabel: 'Made-up stop if'
}

// jsdom has no Web Animations or media queries: these stand in for the browser's
let animations

function standIns({ reduce = false, animate = true } = {}) {
  animations = []
  vi.stubGlobal('matchMedia', () => ({ matches: reduce }))
  if (animate) {
    HTMLElement.prototype.animate = function (keyframes, options) {
      const animation = new EventTarget()
      animations.push({ element: this, keyframes, options, animation })
      return animation
    }
  }
}

function render(options) {
  standIns(options)
  document.body.innerHTML = nunjucksEnvironment.renderString(
    '{% from "flip-card/macro.njk" import appFlipCard %}' +
      '{% call appFlipCard({ index: "07", text: text, back: back }) %}<p>Made-up front</p>{% endcall %}',
    { text, back: { question: 'Made up?', why: 'Because.', stopIf: 'Never.' } }
  )
  const card = document.querySelector('.flip-card')
  flipCard(card)
  return {
    card,
    front: card.querySelector('.flip-front'),
    back: card.querySelector('.flip-back'),
    turnOver: card.querySelector('.flip-front .flip-turn'),
    turnBack: card.querySelector('.flip-back .flip-turn')
  }
}

const inert = (...faces) => faces.map((face) => face.hasAttribute('inert'))

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  delete HTMLElement.prototype.animate
})

describe('the flip card', () => {
  test('makes the back inert when it starts: without JavaScript both faces can be reached', () => {
    const { front, back } = render()

    expect(inert(front, back)).toEqual([false, true])
  })

  test('turns over, lifting the card off its shadow, and hands over the faces edge-on', () => {
    const { card, front, back, turnOver, turnBack } = render()

    turnOver.click()

    const [turning, lifting] = animations
    expect(turning.element.className).toBe('flip-inner is-moving')
    expect(turning.keyframes.map(({ transform }) => transform)).toEqual([
      'translateZ(0) rotateZ(0deg) rotateY(0deg)',
      'translateZ(90px) rotateZ(-1.5deg) rotateY(90deg)',
      'translateZ(0) rotateZ(0deg) rotateY(180deg)'
    ])
    expect(turning.options).toEqual({
      duration: 760,
      easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)'
    })
    expect(lifting.element.className).toBe('flip-shadow')
    expect(card.classList.contains('is-back')).toBe(false)

    vi.advanceTimersByTime(380)
    expect(card.classList.contains('is-back')).toBe(true)
    expect(inert(front, back)).toEqual([true, false])
    expect(document.activeElement).toBe(turnBack)

    turning.animation.dispatchEvent(new Event('finish'))
    expect(turning.element.className).toBe('flip-inner')
  })

  test('ignores another press while it turns, then turns back the other way', () => {
    const { card, front, back, turnOver, turnBack } = render()

    turnOver.click()
    turnOver.click()
    expect(animations).toHaveLength(2)

    vi.advanceTimersByTime(380)
    turnBack.click()
    expect(animations).toHaveLength(2)

    animations[0].animation.dispatchEvent(new Event('finish'))
    turnBack.click()
    expect(animations[2].keyframes.at(-1).transform).toBe(
      'translateZ(0) rotateZ(0deg) rotateY(360deg)'
    )
    expect(animations[2].keyframes[1].transform).toContain('rotateZ(1.5deg)')

    vi.advanceTimersByTime(380)
    expect(card.classList.contains('is-back')).toBe(false)
    expect(inert(front, back)).toEqual([false, true])
    expect(document.activeElement).toBe(turnOver)
  })

  test('crossfades under reduced motion, turning straight away', () => {
    const { card, turnBack, turnOver } = render({ reduce: true })

    turnOver.click()

    expect(animations).toHaveLength(1)
    expect(animations[0].keyframes).toEqual([
      { opacity: 1 },
      { opacity: 0.2 },
      { opacity: 1 }
    ])
    expect(animations[0].options).toEqual({ duration: 180 })
    expect(card.classList.contains('is-back')).toBe(true)
    expect(document.activeElement).toBe(turnBack)
  })

  test('still turns where the browser cannot animate', () => {
    const { card, turnOver } = render({ animate: false })

    turnOver.click()

    expect(card.classList.contains('is-back')).toBe(true)
  })
})
