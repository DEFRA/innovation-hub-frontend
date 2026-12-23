import { placeholderParts } from './placeholder-parts.js'

describe('placeholderParts', () => {
  test('splits copy at its placeholders', () => {
    expect(placeholderParts('{{one}} is part of {{two}}. {{why}}')).toEqual([
      { name: 'one' },
      { text: ' is part of ' },
      { name: 'two' },
      { text: '. ' },
      { name: 'why' }
    ])
  })

  test('leaves copy without placeholders whole', () => {
    expect(placeholderParts('Made up')).toEqual([{ text: 'Made up' }])
  })
})
