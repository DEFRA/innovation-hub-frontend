import { ideaNumber } from './idea-number.js'

describe('#ideaNumber', () => {
  test('gives at least two digits', () => {
    expect([ideaNumber(7), ideaNumber(42), ideaNumber(101)]).toEqual([
      '07',
      '42',
      '101'
    ])
  })
})
