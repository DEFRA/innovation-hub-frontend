import { madeUpItem } from '#/test-helpers/content-view.js'
import { ideaLookup, liveIdeas } from './ideas.js'

const experiments = [
  madeUpItem('experiment', 'made-up-two', { id: 2, title: 'Made-up two' }),
  madeUpItem('experiment', 'made-up-one', { id: 1, title: 'Made-up one' })
]

describe('liveIdeas', () => {
  test('counts each experiment and numbered group entry once, in number order', () => {
    const areas = [
      madeUpItem('area', 'made-up-themes', {
        groups: [
          { entries: [{ idea: 5 }, { idea: 2 }, { title: 'Unnumbered' }] }
        ]
      }),
      madeUpItem('area', 'made-up-sequence', {})
    ]

    expect(liveIdeas(areas, experiments)).toEqual([1, 2, 5])
  })
})

describe('ideaLookup', () => {
  test('gives an idea’s title and page by its number', () => {
    expect(ideaLookup(experiments)(2)).toEqual({
      id: 2,
      title: 'Made-up two',
      href: '/experiment/made-up-two'
    })
  })

  test('refuses a number no experiment has', () => {
    expect(() => ideaLookup(experiments)(9)).toThrow(
      'No experiment has the idea number 9'
    )
  })
})
