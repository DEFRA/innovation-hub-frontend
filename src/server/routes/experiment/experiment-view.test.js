import { experimentQuery, experimentView } from './experiment-view.js'
import {
  madeUpExperimentView,
  madeUpFullExperiment as experiment,
  madeUpItem,
  madeUpProse
} from '#/test-helpers/content-view.js'

describe('#experimentQuery', () => {
  test('reads the experiment’s page, its copy, and the kinds its sections draw on', () => {
    expect(experimentQuery('made-up-experiment-1')).toEqual({
      path: '/experiment/made-up-experiment-1',
      items: [
        'page/experiment-page',
        'page/diagram-assembly-line',
        'page/diagram-delivery-passport',
        'page/diagram-evidence-stack',
        'page/diagram-inquiry-stack',
        'page/diagram-know-before-team',
        'page/diagram-know-before-you-build',
        'page/diagram-living-land-shift',
        'page/diagram-prevent-reconcile',
        'page/diagram-prevent-reconcile-shift',
        'page/diagram-proactive-funding'
      ],
      kinds: [
        'experiment',
        'makeOrBreak',
        'priorityOutcomeMap',
        'priorityOutcome',
        'originalExperiment'
      ]
    })
  })
})

describe('#experimentView', () => {
  const view = (page, options) =>
    experimentView(madeUpExperimentView(page, options))

  test('gives the hero, the page’s title and description, and the area’s colour', () => {
    const page = experiment(4, 'made-up-sequence', {
      theIdea: madeUpProse('A made-up idea.', 'And a note.')
    })
    const result = view(page)

    expect(result.meta).toEqual({
      title: 'Made-up experiment 4 / Made-up hub',
      description: 'A made-up idea. And a note.'
    })
    expect(result.current).toBe('made-up-sequence')
    expect(result.pageClass).toBe('curated-detail colour-wash-coral')
    expect(result.area).toEqual({
      key: 'made-up-sequence',
      name: 'Made-up sequence',
      colour: 'coral'
    })
    expect(result.experiment).toMatchObject({
      number: '04',
      title: 'Made-up experiment 4',
      wild: false,
      eyebrow: 'Made-up experiment 04',
      illustration: {
        src: '/media/drawing-4.svg',
        alt: 'A drawing of Made-up experiment 4'
      }
    })
    expect(result.prose.values).toEqual({ currentYear: 2026 })
  })

  test('fills the copy’s year from the content’s date, not the clock', () => {
    vi.useFakeTimers({ now: new Date('2031-06-01T00:00:00Z') })
    try {
      const content = madeUpExperimentView(experiment(4, 'made-up-sequence'))
      content.version.contentDate = '2025-12-31T23:00:00.000Z'

      expect(experimentView(content).prose.values).toEqual({
        currentYear: 2025
      })
    } finally {
      vi.useRealTimers()
    }
  })

  test('adds a class for each of the experiment’s looks, and marks a wild card', () => {
    const result = view(
      experiment(4, 'made-up-sequence', {
        role: 'wildcard',
        looks: ['hero-large', 'flip-two-columns']
      })
    )

    expect(result.pageClass).toBe(
      'curated-detail colour-wash-coral look-hero-large look-flip-two-columns'
    )
    expect(result.experiment.wild).toBe(true)
  })

  test('uses the experiment’s own headings where it has them, and the page’s otherwise', () => {
    expect(view(experiment(4, 'made-up-sequence')).headings).toEqual({
      evidence: 'What made-up people told us',
      ideaNote: 'Made-up note',
      why: 'Why it matters, made up',
      smallest: 'The smallest made-up experiment'
    })
    expect(
      view(
        experiment(4, 'made-up-sequence', {
          headings: { evidence: 'Made-up findings', smallest: 'Two made up' }
        })
      ).headings
    ).toMatchObject({ evidence: 'Made-up findings', smallest: 'Two made up' })
  })

  test('tags the benefits with each domain named, or with the words as they are, or not at all', () => {
    const tags = (value) =>
      view(
        experiment(4, 'made-up-sequence', {
          value: { ...experiment(4, 'x').data.value, ...value }
        })
      ).experiment.value.tags

    expect(tags({ whereTags: ['trade', 'farming'] })).toEqual([
      'Made-up trade',
      'Made-up farming'
    ])
    expect(tags({})).toEqual(['Made-up places'])
    expect(tags({ where: undefined })).toEqual([])
  })

  test('links connected ideas that have a page, and marks those with no number as new', () => {
    const other = experiment(7, 'made-up-themes')
    const page = experiment(4, 'made-up-sequence', {
      connectedIdeas: {
        inPack: [
          { idea: 7, title: 'Has a page' },
          { idea: 12, title: 'Has no page' },
          { title: 'Not numbered yet' }
        ],
        defraWork: ['Made-up work'],
        note: 'A made-up note.'
      }
    })

    const { connections } = view(page, {
      experiments: [page, other]
    }).experiment

    expect(connections).toEqual({
      inPack: [
        {
          number: '07',
          title: 'Has a page',
          href: '/experiment/made-up-experiment-7'
        },
        { number: '12', title: 'Has no page' },
        { number: 'NEW', title: 'Not numbered yet', soon: true }
      ],
      defraWork: ['Made-up work'],
      note: undefined
    })
  })

  test('shows the connection note only when the experiment says to', () => {
    const page = experiment(4, 'made-up-sequence', {
      connectedIdeas: {
        inPack: [],
        defraWork: [],
        note: 'A made-up note.',
        noteOnPage: true
      }
    })

    expect(view(page).experiment.connections.note).toBe('A made-up note.')
  })

  test('gives the make-or-break question and the priority outcomes for its idea number', () => {
    const page = experiment(4, 'made-up-sequence')
    const result = view(page, {
      kinds: {
        makeOrBreak: [
          madeUpItem('makeOrBreak', '4', {
            question: 'Made up?',
            why: 'Because.',
            stopIf: 'Never.'
          }),
          madeUpItem('makeOrBreak', '5', {
            question: 'Another?',
            why: 'Because.',
            stopIf: 'Never.'
          })
        ],
        priorityOutcomeMap: [
          madeUpItem('priorityOutcomeMap', '4', {
            outcomes: ['Made-up time', 'Made-up cost']
          })
        ],
        priorityOutcome: [
          madeUpItem('priorityOutcome', 'cost', {
            name: 'Made-up cost',
            text: 'Spend less made-up money.'
          }),
          madeUpItem('priorityOutcome', 'time', {
            name: 'Made-up time',
            text: 'Take less made-up time.'
          })
        ]
      }
    })

    expect(result.experiment.makeOrBreak).toEqual({
      question: 'Made up?',
      why: 'Because.',
      stopIf: 'Never.'
    })
    expect(result.experiment.outcomes).toEqual([
      { name: 'Made-up time', text: 'Take less made-up time.' },
      { name: 'Made-up cost', text: 'Spend less made-up money.' }
    ])
  })

  test('fails, naming it, for a priority outcome the content does not have', () => {
    expect(() =>
      view(experiment(4, 'made-up-sequence'), {
        kinds: {
          priorityOutcomeMap: [
            madeUpItem('priorityOutcomeMap', '4', { outcomes: ['Missing'] })
          ]
        }
      })
    ).toThrow('Idea 4 names a missing priority outcome: Missing')
  })

  test('gives the parts of how to test it that the experiment has, in order, the caution marked', () => {
    const page = experiment(4, 'made-up-sequence', {
      headings: { hypothesis: 'A made-up guess' },
      explore: {
        caution: madeUpProse('Careful.'),
        hypothesis: madeUpProse('A guess.'),
        aiRole: madeUpProse('Made-up AI.')
      }
    })

    expect(view(page).experiment.explore).toEqual([
      {
        heading: 'A made-up guess',
        blocks: madeUpProse('A guess.'),
        caution: false
      },
      {
        heading: 'Made-up AI opportunity',
        blocks: madeUpProse('Made-up AI.'),
        caution: false
      },
      {
        heading: 'Handle the made-up with care',
        blocks: madeUpProse('Careful.'),
        caution: true
      }
    ])
  })

  test('counts the common questions, by group and in all', () => {
    const page = experiment(4, 'made-up-sequence', {
      questions: {
        title: 'Made-up questions',
        intro: 'Made up.',
        groups: [
          { title: 'One', questions: ['A?'] },
          { title: 'Two', questions: ['B?', 'C?'] }
        ]
      }
    })
    const { questions } = view(page).experiment

    expect(questions.countLine).toBe('2 made-up topics · 3 questions')
    expect(
      questions.groups.map(({ number, count }) => [number, count])
    ).toEqual([
      ['01', '1 made-up question'],
      ['02', '2 made-up questions']
    ])
  })

  test('gives the experiments either side in its area, and none past its ends', () => {
    const first = experiment(1, 'made-up-sequence')
    const elsewhere = experiment(2, 'made-up-themes')
    const middle = experiment(3, 'made-up-sequence')
    const last = experiment(4, 'made-up-sequence')
    const experiments = [first, elsewhere, middle, last]

    expect(view(middle, { experiments })).toMatchObject({
      previous: { slug: 'made-up-experiment-1', title: 'Made-up experiment 1' },
      next: { slug: 'made-up-experiment-4', title: 'Made-up experiment 4' }
    })
    expect(view(first, { experiments }).previous).toBeUndefined()
    expect(view(last, { experiments }).next).toBeUndefined()
  })

  test('fails, naming it, for an experiment of an area the content does not have', () => {
    expect(() => view(experiment(4, 'not-an-area'))).toThrow(
      'Experiment made-up-experiment-4 belongs to a missing area: not-an-area'
    )
  })
})
