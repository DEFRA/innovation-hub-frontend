/**
 * Turns a two-sided card. The card lifts toward the reader, turns over and settles, while its
 * shadow stays on the table, drifting out and fading as the card lifts; under reduced motion it
 * crossfades instead. The face turned away is inert, so the keyboard and screen readers reach
 * only the face showing, and after a turn focus moves to the turn button on the new face.
 */
const timing = { duration: 760, easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)' }

const shadowLift = [
  { transform: 'translate(7px, 7px) scale(1)', opacity: 1 },
  {
    transform: 'translate(22px, 26px) scale(0.94)',
    opacity: 0.45,
    offset: 0.5
  },
  { transform: 'translate(7px, 7px) scale(1)', opacity: 1 }
]

const crossfade = [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }]

/** The card's turn from one face to the other: rising and tilting as it passes edge-on */
function turnFrames(toBack) {
  const from = toBack ? 0 : 180
  const to = toBack ? 180 : 360
  const tilt = toBack ? -1.5 : 1.5
  return [
    { transform: `translateZ(0) rotateZ(0deg) rotateY(${from}deg)` },
    {
      transform: `translateZ(90px) rotateZ(${tilt}deg) rotateY(${from + 90}deg)`,
      offset: 0.5
    },
    { transform: `translateZ(0) rotateZ(0deg) rotateY(${to}deg)` }
  ]
}

export function flipCard(card) {
  const inner = card.querySelector('.flip-inner')
  const shadow = card.querySelector('.flip-shadow')
  const front = card.querySelector('.flip-front')
  const back = card.querySelector('.flip-back')
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let turning = false

  function show(toBack) {
    card.classList.toggle('is-back', toBack)
    front.toggleAttribute('inert', toBack)
    back.toggleAttribute('inert', !toBack)
    const face = toBack ? back : front
    face.querySelector('.flip-turn').focus({ preventScroll: true })
  }

  function turn(toBack) {
    if (turning || toBack === card.classList.contains('is-back')) {
      return
    }

    if (reduceMotion.matches || typeof inner.animate !== 'function') {
      inner.animate?.(crossfade, { duration: 180 })
      show(toBack)
      return
    }

    turning = true
    inner.classList.add('is-moving')
    const animation = inner.animate(turnFrames(toBack), timing)
    shadow.animate(shadowLift, timing)
    // The reachable face changes as the card passes edge-on
    window.setTimeout(() => show(toBack), timing.duration / 2)
    animation.addEventListener('finish', () => {
      inner.classList.remove('is-moving')
      turning = false
    })
  }

  back.toggleAttribute('inert', true)
  front.querySelector('.flip-turn').addEventListener('click', () => turn(true))
  back.querySelector('.flip-turn').addEventListener('click', () => turn(false))
}
