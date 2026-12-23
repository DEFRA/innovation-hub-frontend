import { compositions, experimentCard, ideaNumber } from './compositions.js'
import {
  madeUpAreaView,
  madeUpCuratedExperiment as experiment
} from '#/test-helpers/content-view.js'

describe('#ideaNumber', () => {
  test('gives at least two digits', () => {
    expect([ideaNumber(7), ideaNumber(42), ideaNumber(101)]).toEqual([
      '07',
      '42',
      '101'
    ])
  })
})

describe('#experimentCard', () => {
  test('gives the card’s slug, number, words and drawing', () => {
    expect(experimentCard(experiment(3, 'made-up-sequence', 'core'))).toEqual({
      slug: 'made-up-experiment-3',
      number: '03',
      title: 'Made-up experiment 3',
      note: 'Made-up note 3.',
      illustration: '/media/drawing-3.svg'
    })
  })
})

describe('the sequencing composition', () => {
  const sequence = (experiments) => {
    const content = madeUpAreaView('made-up-sequence', { experiments })
    return compositions.sequencing(content.page, content)
  }

  test('puts the foundation first, then its extension, then what follows, in order', () => {
    const view = sequence([
      experiment(4, 'made-up-sequence', 'unlocked'),
      experiment(2, 'made-up-sequence', 'next-phase'),
      experiment(1, 'made-up-sequence', 'core'),
      experiment(5, 'made-up-sequence', 'unlocked'),
      experiment(9, 'made-up-themes', 'unlocked')
    ])

    expect(view.core.number).toBe('01')
    expect(view.next.number).toBe('02')
    expect(view.unlocked.map(({ number }) => number)).toEqual(['04', '05'])
    expect(view.single).toBe(false)
  })

  test('says when one card follows', () => {
    const view = sequence([experiment(4, 'made-up-sequence', 'unlocked')])

    expect(view.single).toBe(true)
    expect(view.core).toBeUndefined()
  })
})

describe('the hub composition', () => {
  function hub(experiments, alsoShows) {
    const content = madeUpAreaView('made-up-sequence', { experiments })
    content.page.data = { ...content.page.data, template: 'hub', alsoShows }
    return compositions.hub(content.page, content)
  }

  test('shows experiments from other areas first, keeping their area’s colour and name', () => {
    const view = hub(
      [
        experiment(1, 'made-up-sequence', 'core'),
        experiment(2, 'made-up-sequence', 'flavour'),
        experiment(7, 'made-up-themes', 'basic'),
        experiment(3, 'made-up-sequence', 'flavour')
      ],
      [7]
    )

    expect(view.core.number).toBe('01')
    expect(view.flavours.map(({ number }) => number)).toEqual([
      '07',
      '02',
      '03'
    ])
    expect(view.flavours[0].home).toEqual({
      name: 'Made-up themes',
      colour: 'yellow'
    })
    expect(view.flavours[1].home).toBeUndefined()
  })

  test('draws a branch to the centre of each flavour’s row, with an arrow class for each', () => {
    const view = hub(
      [
        experiment(2, 'made-up-sequence', 'flavour'),
        experiment(3, 'made-up-sequence', 'flavour'),
        experiment(4, 'made-up-sequence', 'flavour')
      ],
      undefined
    )

    expect(view.branchPath).toBe(
      'M0 50H45 M45 16.666666666666664V83.33333333333334 M45 16.666666666666664H100 M45 50H100 M45 83.33333333333334H100'
    )
    expect(view.branches).toEqual([
      'branch-1-of-3',
      'branch-2-of-3',
      'branch-3-of-3'
    ])
  })

  test('draws no branches when there are no flavours', () => {
    const view = hub([experiment(1, 'made-up-sequence', 'core')], undefined)

    expect(view.branchPath).toBe('')
    expect(view.branches).toEqual([])
  })

  test('fails, naming the number, when it also shows a missing experiment', () => {
    expect(() => hub([], [99])).toThrow(
      'Area made-up-sequence also shows a missing experiment: 99'
    )
  })

  test('fails with more flavours than the stylesheet places arrows for', () => {
    const many = Array.from({ length: 9 }, (_, i) =>
      experiment(i + 1, 'made-up-sequence', 'flavour')
    )

    expect(() => hub(many, undefined)).toThrow(
      'Area made-up-sequence has 9 flavours; the hub draws 8 at most'
    )
  })
})
