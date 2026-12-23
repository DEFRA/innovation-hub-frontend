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

describe('the stages composition', () => {
  function stagesOf(experiments, { media } = {}) {
    const content = madeUpAreaView('made-up-sequence', { experiments })
    content.page.data = {
      ...content.page.data,
      template: 'stages',
      loop: [
        { mode: 'ASK', question: 'A made-up question?', idea: 1 },
        { mode: 'TRY', question: 'Another made-up question?', idea: 7 }
      ]
    }
    if (media) {
      const areaPage = content.items['page/area-page']
      areaPage.data.media = media
      areaPage.media = {
        'media/made-up.mp4': '/media/video-key.mp4',
        'media/made-up.jpg': '/media/poster-key.jpg',
        'media/made-up.vtt': '/media/captions-key.vtt'
      }
    }
    return compositions.stages(content.page, content)
  }

  const withAlternatives = (item) => ({
    ...item,
    data: {
      ...item.data,
      examples: [
        {
          id: 21,
          title: 'A made-up way',
          line: 'Made up.',
          reachFor: 'Made-up reach.',
          limit: 'Made-up limit.',
          illustration: 'media/illustrations/made-up-way.svg'
        }
      ],
      examplesNote: 'A made-up note.'
    },
    media: {
      ...item.media,
      'media/illustrations/made-up-way.svg': '/media/way-key.svg'
    }
  })

  test('gives each stage its experiment’s card and question, in the loop’s order', () => {
    const view = stagesOf([
      experiment(7, 'made-up-themes', 'basic'),
      experiment(1, 'made-up-sequence', 'stage')
    ])

    expect(
      view.stages.map(({ number, question }) => [number, question])
    ).toEqual([
      ['01', 'A made-up question?'],
      ['07', 'Another made-up question?']
    ])
    expect(view.loopContext).toEqual({
      type: 'paragraph',
      content: [{ text: 'And a second paragraph.' }]
    })
  })

  test('shows the ways to answer a stage led by one of the area’s own experiments', () => {
    const view = stagesOf([
      withAlternatives(experiment(1, 'made-up-sequence', 'stage')),
      withAlternatives(experiment(7, 'made-up-themes', 'basic'))
    ])

    expect(view.stages[0].alternatives).toEqual([
      {
        id: 21,
        title: 'A made-up way',
        line: 'Made up.',
        reachFor: 'Made-up reach.',
        limit: 'Made-up limit.',
        illustration: '/media/way-key.svg'
      }
    ])
    expect(view.stages[0].alternativesNote).toBe('A made-up note.')
    expect(view.stages[1].alternatives).toBeUndefined()
  })

  test('links to the concept video only when the content has one', () => {
    const experiments = [
      experiment(1, 'made-up-sequence', 'stage'),
      experiment(7, 'made-up-themes', 'basic')
    ]

    expect(stagesOf(experiments).video).toBeUndefined()
    expect(
      stagesOf(experiments, {
        media: {
          conceptVideo: 'media/made-up.mp4',
          conceptVideoPoster: 'media/made-up.jpg',
          conceptVideoCaptions: 'media/made-up.vtt'
        }
      }).video
    ).toEqual({
      src: '/media/video-key.mp4',
      poster: '/media/poster-key.jpg',
      captions: '/media/captions-key.vtt'
    })
  })

  test('fails, naming the number, for a stage with no experiment', () => {
    expect(() =>
      stagesOf([experiment(1, 'made-up-sequence', 'stage')])
    ).toThrow('Area made-up-sequence has a stage for a missing experiment: 7')
  })
})

describe('the themes composition', () => {
  function themesOf(experiments, data = {}) {
    const content = madeUpAreaView('made-up-themes', { experiments })
    content.page.data = { ...content.page.data, ...data }
    return compositions.themes(content.page, content)
  }

  test('numbers the groups, and links each entry whose idea has a page', () => {
    const view = themesOf([experiment(3, 'made-up-themes', 'basic')])

    expect(view.numbered).toBe(true)
    expect(view.groups).toEqual([
      {
        number: '01',
        id: 1,
        name: 'A made-up group',
        note: 'Made up.',
        count: 2,
        entries: [
          {
            number: '03',
            title: 'A made-up entry',
            line: 'Made up.',
            status: undefined,
            href: '/experiment/made-up-experiment-3'
          },
          {
            number: undefined,
            title: 'No page yet',
            line: 'Made up.',
            status: undefined,
            href: undefined
          }
        ]
      }
    ])
  })

  test('leaves an entry whose idea has no page unlinked', () => {
    const view = themesOf([])

    expect(view.groups[0].entries[0].href).toBeUndefined()
    expect(view.groups[0].entries[0].number).toBe('03')
  })

  test('leaves the groups unnumbered when the area says so', () => {
    expect(themesOf([], { groupsUnnumbered: true }).numbered).toBe(false)
  })
})

describe('the wild composition', () => {
  test('gives a card for each of the area’s experiments', () => {
    const content = madeUpAreaView('made-up-sequence', {
      experiments: [
        experiment(4, 'made-up-sequence', 'wildcard'),
        experiment(5, 'made-up-themes', 'basic'),
        experiment(6, 'made-up-sequence', 'wildcard')
      ]
    })

    expect(
      compositions.wild(content.page, content).cards.map(({ id }) => id)
    ).toEqual([4, 6])
  })
})
