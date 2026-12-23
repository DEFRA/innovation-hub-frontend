import { plainText } from './plain-text.js'

describe('#plainText', () => {
  test('joins the words of the paragraphs, links included, and leaves out formatting and other blocks', () => {
    expect(
      plainText([
        {
          type: 'paragraph',
          content: [
            { text: 'A ' },
            { text: 'made-up', strong: true },
            { link: '/made-up', content: [{ text: ' link' }] },
            { text: '.' }
          ]
        },
        { type: 'break' },
        { type: 'paragraph', content: [{ text: 'And more.' }] }
      ])
    ).toBe('A made-up link. And more.')
  })
})
