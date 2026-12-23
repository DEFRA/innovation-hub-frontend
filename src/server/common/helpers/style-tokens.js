/**
 * The classes that stand in for values today's pages set in inline styles, which the content
 * security policy does not allow (spec 003 research R5). Each list matches a Sass loop in
 * src/client/stylesheets/tokens/, and a test checks the built CSS has every class named here. A
 * value off its list throws, so a page never asks for a class that does not exist.
 */

// The site's own colours that content may name
export const tones = [
  'coral',
  'orange',
  'yellow',
  'cyan',
  'blue',
  'green',
  'pink',
  'lavender',
  'cream',
  'offwhite'
]

export const scales = {
  grow: { min: 1, max: 40 },
  steps: { min: 1, max: 6 },
  deliverability: { min: 1, max: 3 },
  impact: { min: 3, max: 9 },
  offset: { min: -3.5, max: 3.5 },
  branches: { min: 1, max: 8 }
}

function check(name, value, { min, max }, step = 1) {
  if (
    typeof value !== 'number' ||
    value < min ||
    value > max ||
    !Number.isInteger(value / step)
  ) {
    throw new RangeError(
      `${name} must be ${min} to ${max} in steps of ${step}, not ${value}`
    )
  }
}

// 8.5 is 8-5 and -1.5 is minus-1-5: class names hold no dots or leading minus signs
function halfName(value) {
  const name = Number.isInteger(value)
    ? `${Math.abs(value)}`
    : `${Math.trunc(Math.abs(value))}-5`
  return value < 0 ? `minus-${name}` : name
}

export function toneClass(name) {
  if (!tones.includes(name)) {
    throw new RangeError(`${name} is not one of the site's colours`)
  }
  return `tone-${name}`
}

/** A share of a bar: grow-12 takes 12 parts of the row. */
export function growClass(count) {
  check('A count', count, scales.grow)
  return `grow-${count}`
}

/** A row of equal columns: steps-3 lays it out in three. */
export function stepsClass(count) {
  check('A number of columns', count, scales.steps)
  return `steps-${count}`
}

/** Where a counter sits on the impact matrix, and how far it fans out from others on its point. */
export function matrixClasses({ deliverability, impact, offset = 0 }) {
  check('Deliverability', deliverability, scales.deliverability, 0.5)
  check('Impact', impact, scales.impact, 0.5)
  check('An offset', offset, scales.offset, 0.5)
  return [
    `matrix-deliverability-${halfName(deliverability)}`,
    `matrix-impact-${halfName(impact)}`,
    `matrix-offset-${halfName(offset)}`
  ].join(' ')
}

/** The hub's branch arrow for row `position` of `count`, counting from 1. */
export function branchClass(position, count) {
  check('A number of rows', count, scales.branches)
  check('A row', position, { min: 1, max: count })
  return `branch-${position}-of-${count}`
}

const halves = ({ min, max }) =>
  Array.from({ length: (max - min) * 2 + 1 }, (_, index) => min + index / 2)
const counts = ({ min, max }) =>
  Array.from({ length: max - min + 1 }, (_, index) => min + index)

/** Every class these functions can give, for the test against the built CSS. */
export function allTokenClasses() {
  return [
    ...tones.map(toneClass),
    ...counts(scales.grow).map(growClass),
    ...counts(scales.steps).map(stepsClass),
    ...halves(scales.deliverability).map(
      (value) => `matrix-deliverability-${halfName(value)}`
    ),
    ...halves(scales.impact).map((value) => `matrix-impact-${halfName(value)}`),
    ...halves(scales.offset).map((value) => `matrix-offset-${halfName(value)}`),
    ...counts(scales.branches).flatMap((count) =>
      counts({ min: 1, max: count }).map((position) =>
        branchClass(position, count)
      )
    )
  ]
}
