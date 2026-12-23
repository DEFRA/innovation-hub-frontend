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

  test('names an idea with no page, such as a hidden card, without a link: by its original idea, or its area entry', () => {
    const idea = ideaLookup(experiments, {
      originals: [
        madeUpItem('originalExperiment', 'made-up-nine', {
          id: 9,
          title: 'Made-up original nine'
        })
      ],
      areas: [
        madeUpItem('area', 'made-up-themes', {
          groups: [{ entries: [{ idea: 7, title: 'Made-up entry seven' }] }]
        })
      ]
    })

    expect(idea(9)).toEqual({ id: 9, title: 'Made-up original nine' })
    expect(idea(7)).toEqual({ id: 7, title: 'Made-up entry seven' })
  })

  test('gives a number named nowhere else, such as a hidden card’s on a workshop canvas, alone', () => {
    expect(ideaLookup(experiments)(9)).toEqual({ id: 9 })
  })
})
