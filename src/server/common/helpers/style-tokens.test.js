import {
  allTokenClasses,
  branchClass,
  growClass,
  matrixClasses,
  stepsClass,
  toneClass
} from './style-tokens.js'

describe('#styleTokens', () => {
  test('names a colour, a share, a row of columns, a matrix point and a branch', () => {
    expect(toneClass('lavender')).toBe('tone-lavender')
    expect(growClass(12)).toBe('grow-12')
    expect(stepsClass(3)).toBe('steps-3')
    expect(
      matrixClasses({ deliverability: 3, impact: 8.5, offset: -1.5 })
    ).toBe('matrix-deliverability-3 matrix-impact-8-5 matrix-offset-minus-1-5')
    expect(matrixClasses({ deliverability: 1.5, impact: 3 })).toBe(
      'matrix-deliverability-1-5 matrix-impact-3 matrix-offset-0'
    )
    expect(branchClass(2, 3)).toBe('branch-2-of-3')
  })

  test.each([
    ['a colour off the list', () => toneClass('red')],
    ['a share of 0', () => growClass(0)],
    ['a share over 40', () => growClass(41)],
    ['a share that is not whole', () => growClass(2.5)],
    ['seven columns', () => stepsClass(7)],
    [
      'an impact under 3',
      () => matrixClasses({ deliverability: 1, impact: 2 })
    ],
    [
      'an impact off the half points',
      () => matrixClasses({ deliverability: 1, impact: 8.25 })
    ],
    [
      'a deliverability over 3',
      () => matrixClasses({ deliverability: 4, impact: 9 })
    ],
    [
      'an offset past 3.5',
      () => matrixClasses({ deliverability: 1, impact: 9, offset: 4 })
    ],
    ['a row past the last', () => branchClass(4, 3)],
    ['more than eight rows', () => branchClass(1, 9)],
    ['a value that is not a number', () => growClass('12')]
  ])('refuses %s', (_, make) => {
    expect(make).toThrow(RangeError)
  })

  test('lists each class once', () => {
    const classes = allTokenClasses()

    expect(new Set(classes).size).toBe(classes.length)
    expect(classes).toHaveLength(10 + 40 + 6 + 5 + 13 + 15 + 36)
  })
})
