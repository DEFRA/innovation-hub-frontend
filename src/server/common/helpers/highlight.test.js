import { highlightParts } from './highlight.js'

describe('#highlightParts', () => {
  test('splits a sentence around its highlights, in order', () => {
    expect(
      highlightParts('Made up by people, for made-up users.', [
        'people',
        'made-up users'
      ])
    ).toEqual([
      { text: 'Made up by ' },
      { text: 'people', mark: true },
      { text: ', for ' },
      { text: 'made-up users', mark: true },
      { text: '.' }
    ])
  })

  test('a highlight at either end leaves no empty part', () => {
    expect(highlightParts('Made up', ['Made', 'up'])).toEqual([
      { text: 'Made', mark: true },
      { text: ' ' },
      { text: 'up', mark: true }
    ])
  })

  test('refuses a highlight the sentence does not hold in that order', () => {
    expect(() => highlightParts('A made-up sentence', ['missing'])).toThrow(
      'The highlight "missing" is not in its sentence'
    )
    expect(() =>
      highlightParts('first then second', ['second', 'first'])
    ).toThrow('"first"')
  })
})
