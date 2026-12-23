import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpExperimentView,
  madeUpFullExperiment as experiment,
  madeUpItem,
  madeUpProse
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

describe('the experiment page', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
  })

  async function open(page, options) {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpExperimentView(page, options)
    })
    const response = await server.inject({
      url: `/experiment/${page.key}`,
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  const withData = (data) => experiment(4, 'made-up-sequence', data)

  test('has the experiment’s title, its area marked in the header, and its looks', async () => {
    const $ = await open(withData({ looks: ['hero-large'] }))

    expect($('title').text()).toBe('Made-up experiment 4 / Made-up hub')
    expect($('.curated-pack').attr('class')).toBe(
      'curated-pack curated-detail colour-wash-coral look-hero-large'
    )
    expect($('.curated-header [aria-current]').attr('href')).toBe(
      '/area/made-up-sequence'
    )
  })

  test('shows the hero: number, title, note and drawing, and a wild card’s stamp', async () => {
    const $ = await open(withData({ role: 'wildcard' }))

    expect($('.curated-detail-hero').attr('class')).toBe(
      'curated-detail-hero colour-coral'
    )
    expect($('.curated-back-link').attr('href')).toBe('/')
    expect(texts($, '.curated-detail-heading .eyebrow')).toEqual([
      'Made-up experiment 04'
    ])
    expect(texts($, '.curated-wild-stamp')).toEqual([
      'Made-up inspiration only'
    ])
    expect($('h1').text()).toBe('Made-up experiment 4')
    expect(texts($, '.curated-role-note')).toEqual(['Made-up note 4.'])
    expect(texts($, '.curated-detail-mark > span')).toEqual(['04'])
    expect($('.curated-detail-mark img').attr('src')).toBe(
      '/media/drawing-4.svg'
    )
    expect($('.curated-detail-mark img').attr('alt')).toBe(
      'A drawing of Made-up experiment 4'
    )
  })

  test('numbers its sections, and leaves the stamp off other roles', async () => {
    const $ = await open(withData())

    expect($('.curated-wild-stamp')).toHaveLength(0)
    expect(texts($, '.curated-section-index')).toEqual([
      '01The made-up problem',
      '02What made-up people told us',
      '03The made-up idea',
      '04Made-up benefits',
      '06The smallest made-up experiment',
      '07Made-up connections'
    ])
  })

  test('leads the problem with its first paragraph', async () => {
    const $ = await open(withData())

    expect(texts($, '.problem-lead')).toEqual(['A made-up problem.'])
    expect(texts($, '.problem-support p')).toEqual(['More of it.'])
  })

  describe('the evidence', () => {
    test('shows who it came from, the quotes with their roles, and the gap', async () => {
      const $ = await open(
        withData({
          evidence: {
            who: 'Made-up people.',
            quotes: [
              { text: 'Made up.', role: 'A made-up role' },
              { text: 'Unattributed.' }
            ],
            gap: 'Everything made up.'
          }
        })
      )

      expect($('.curated-evidence details').attr('open')).toBe('open')
      expect(texts($, '.evidence-summary-label')).toEqual(['Made-up evidence'])
      expect(texts($, '.evidence-who')).toEqual(['Made-up people.'])
      expect(texts($, '.evidence-quotes blockquote p')).toEqual([
        '“Made up.”',
        '“Unattributed.”'
      ])
      expect(texts($, '.evidence-quotes cite')).toEqual(['A made-up role'])
      expect($('.evidence-finding-group')).toHaveLength(0)
      expect(texts($, '.evidence-gap')).toEqual([
        'Not yet made upEverything made up.'
      ])
    })

    test('puts groups of findings first, then the quotes as one more titled group', async () => {
      const $ = await open(
        withData({
          evidence: {
            who: 'Made-up people.',
            quotes: [{ text: 'Made up.' }],
            narrative: madeUpProse('A made-up story.'),
            findings: [
              {
                title: 'Made-up figures',
                body: madeUpProse('Made-up body.'),
                items: [
                  { figure: '1 in 2', text: ' made up', source: 'A source' }
                ]
              }
            ]
          }
        })
      )

      expect(texts($, '.evidence-finding-group h3')).toEqual([
        'Made-up figures',
        'What made-up people said'
      ])
      expect(texts($, '.evidence-finding p')).toEqual(['1 in 2 made up'])
      expect(texts($, '.evidence-finding cite')).toEqual(['A source'])
      expect(texts($, '.evidence-narrative')).toEqual([
        'Made-up body.',
        'A made-up story.'
      ])
    })
  })

  describe('the idea', () => {
    test('shows a single further paragraph as its note', async () => {
      const $ = await open(
        withData({ theIdea: madeUpProse('A made-up idea.', 'One note.') })
      )

      expect(texts($, '.idea-statement > p')).toEqual([
        'A made-up idea.',
        'Made-up noteOne note.'
      ])
      expect($('p.idea-note .idea-note-label').text()).toBe('Made-up note')
    })

    test('lists several further paragraphs under the note, with the experiment’s own label', async () => {
      const $ = await open(
        withData({
          headings: { ideaNote: 'How the made-up parts fit' },
          theIdea: madeUpProse('A made-up idea.', 'One.', 'Two.')
        })
      )

      expect(texts($, 'div.idea-note .idea-note-label')).toEqual([
        'How the made-up parts fit'
      ])
      expect(texts($, 'div.idea-note li')).toEqual(['One.', 'Two.'])
    })

    test('shows phases as cards in order, after the paragraphs that set the scene', async () => {
      const $ = await open(
        withData({
          theIdea: madeUpProse('A made-up idea.', 'Some context.'),
          ideaCards: {
            style: 'phases',
            title: 'Made-up phases',
            cards: [
              { heading: 'Start', body: 'Made up.' },
              { heading: 'Then', body: 'More made up.' }
            ],
            scopes: { first: 'The experiment', later: 'Later, maybe' },
            condition: 'Go on if it works.'
          }
        })
      )

      expect(texts($, '.agent-idea-context p')).toEqual(['Some context.'])
      expect($('.idea-note')).toHaveLength(0)
      expect(texts($, '.agent-phases figcaption')).toEqual(['Made-up phases'])
      expect(texts($, '.agent-phase-heading')).toEqual([
        '01 The experiment',
        '02 Later, maybe'
      ])
      expect(texts($, '.agent-phases h3')).toEqual(['Start', 'Then'])
      expect($('.agent-phase-connector')).toHaveLength(1)
      expect(texts($, '.agent-phase-condition')).toEqual(['Go on if it works.'])
      expect($('.agent-phases li').first().attr('class')).toBe('is-first')
    })

    test('shows parts as cards with no arrows, stacked when there are more than three', async () => {
      const card = (heading) => ({ heading, body: 'Made up.' })
      const $ = await open(
        withData({
          ideaCards: {
            style: 'parts',
            title: 'Made-up parts',
            cards: ['A', 'B', 'C', 'D'].map(card)
          }
        })
      )

      expect($('.agent-phases').attr('class')).toBe('agent-phases is-stacked')
      expect($('.agent-phase-connector')).toHaveLength(0)
      expect($('.agent-phase-scope')).toHaveLength(0)
    })

    test('shows aims as cards after the note', async () => {
      const $ = await open(
        withData({
          theIdea: madeUpProse('A made-up idea.', 'A note.'),
          ideaCards: {
            style: 'aims',
            title: 'Made-up aims',
            cards: [{ heading: 'An aim', body: 'Made up.' }]
          }
        })
      )

      expect(texts($, 'p.idea-note')).toEqual(['Made-up noteA note.'])
      expect($('.idea-note + .agent-phases')).toHaveLength(1)
    })

    test('shows its figure, opening the full image in a new tab', async () => {
      const page = withData({
        figure: {
          media: 'media/made-up-poster.png',
          alt: 'A made-up poster',
          caption: 'Made up.',
          width: 800,
          height: 600
        }
      })
      page.media['media/made-up-poster.png'] = '/media/poster-key.png'
      const $ = await open(page)

      const link = $('.idea-figure a')
      expect(link.attr('href')).toBe('/media/poster-key.png')
      expect(link.attr('target')).toBe('_blank')
      expect(link.attr('rel')).toBe('noopener noreferrer')
      expect(link.find('img').attr('alt')).toBe('A made-up poster')
      expect(link.find('img').attr('width')).toBe('800')
      expect(texts($, '.idea-figure .visually-hidden')).toEqual([
        '(opens the made-up image in a new tab)'
      ])
      expect(texts($, '.idea-figure figcaption')).toEqual(['Made up.'])
    })

    test('shows the common questions, each topic closed', async () => {
      const $ = await open(
        withData({
          questions: {
            title: 'Made-up questions',
            intro: 'Made up.',
            groups: [{ title: 'A topic', questions: ['Made up?', 'Really?'] }]
          }
        })
      )

      expect($('.passport-questions').attr('aria-labelledby')).toBe(
        'passport-questions-title'
      )
      expect($('#passport-questions-title').text()).toBe('Made-up questions')
      expect(texts($, '.passport-questions-count')).toEqual([
        '1 made-up topics · 2 questions'
      ])
      expect(
        $('.passport-question-groups details').attr('open')
      ).toBeUndefined()
      expect(texts($, '.passport-question-groups summary')).toEqual([
        '01 A topic 2 made-up questions'
      ])
      expect(texts($, '.passport-question-groups li')).toEqual([
        'Made up?',
        'Really?'
      ])
    })
  })

  describe('the benefits', () => {
    const value = experiment(4, 'x').data.value

    test('tags where, and lists who, what and why, the figures and the points', async () => {
      const $ = await open(
        withData({
          headings: { why: 'Made-up starting point' },
          value: {
            ...value,
            whereTags: ['farming', 'waste'],
            stats: [{ figure: '42', label: 'made-up figures' }],
            points: ['A made-up point']
          }
        })
      )

      expect(texts($, '.value-where-tags strong')).toEqual([
        'Made-up farming',
        'Made-up waste'
      ])
      expect(texts($, '.value-where small')).toEqual(['Anywhere made up.'])
      expect(texts($, '.value-panel dt')).toEqual([
        'Made-up where',
        'Made-up who',
        'Made-up what',
        'Made-up starting point'
      ])
      expect(texts($, '.value-context-label')).toEqual(['Made-up context.'])
      expect(texts($, '.value-stats div')).toEqual(['42made-up figures'])
      expect(texts($, '.value-points li')).toEqual(['A made-up point'])
    })

    test('shows only the note when there is no where', async () => {
      const $ = await open(withData({ value: { ...value, where: undefined } }))

      expect($('.value-where dd').attr('class')).toBe('is-note-only')
      expect($('.value-where-tags')).toHaveLength(0)
      expect(
        $('.value-stats, .value-context-label, .value-points')
      ).toHaveLength(0)
    })
  })

  describe('the smallest experiment', () => {
    test('is a plain card with its detail when there is no make-or-break question', async () => {
      const $ = await open(
        withData({
          smallestExperiment: {
            first: 'Try it.',
            detail: madeUpProse('In a made-up way.')
          }
        })
      )

      expect($('.flip-card')).toHaveLength(0)
      expect(texts($, '.smallest-card strong')).toEqual(['Try it.'])
      expect(texts($, '.smallest-card p')).toEqual(['In a made-up way.'])
    })

    test('turns over to its make-or-break question, both faces in the page', async () => {
      const $ = await open(
        withData({
          smallestExperiment: {
            first: 'Try it.',
            steps: {
              intro: ['First, set up.'],
              cards: [
                { heading: 'One', body: 'Made up.' },
                { heading: 'Two', body: 'Made up.' }
              ],
              condition: 'Go on if it works.'
            }
          }
        }),
        {
          kinds: {
            makeOrBreak: [
              madeUpItem('makeOrBreak', '4', {
                question: 'Would it work?',
                why: 'Nothing else matters.',
                stopIf: 'It does not.'
              })
            ]
          }
        }
      )

      const card = $('.flip-card')
      expect(card.attr('data-module')).toBe('flip-card')
      expect(card.find('.flip-front').attr('aria-label')).toBe(
        'The made-up experiment'
      )
      expect(texts($, '.flip-front .flip-body > strong')).toEqual(['Try it.'])
      expect(texts($, '.flip-front .flip-body > p')).toEqual(['First, set up.'])
      expect(texts($, '.flip-front .agent-phases h3')).toEqual(['One', 'Two'])
      expect(texts($, '.flip-back .flip-question')).toEqual(['Would it work?'])
      expect(texts($, '.flip-back dl div')).toEqual([
        'Why it comes first, made upNothing else matters.',
        'Stop if, made upIt does not.'
      ])
      expect(texts($, '.flip-index')).toEqual(['04', '04'])
      // The flip-card script shows the turn buttons
      expect(
        $('.flip-turn')
          .map((_i, el) => $(el).attr('hidden'))
          .get()
      ).toEqual(['hidden', 'hidden'])
    })
  })

  test('shows connected ideas, linked when they have a page, and the Defra work', async () => {
    const page = withData({
      connectedIdeas: {
        inPack: [
          { idea: 7, title: 'Has a page' },
          { title: 'Not numbered yet' }
        ],
        defraWork: ['Made-up work'],
        note: 'A made-up note.',
        noteOnPage: true
      }
    })
    const $ = await open(page, {
      experiments: [page, experiment(7, 'made-up-themes')]
    })

    const [linked, soon] = $('.connection-grid li').toArray()
    expect($(linked).find('a').attr('href')).toBe(
      '/experiment/made-up-experiment-7'
    )
    expect(texts($, $(linked))).toEqual(['07Has a page↗'])
    expect($(soon).find('.is-coming-soon')).toHaveLength(1)
    expect(texts($, $(soon))).toEqual([
      'NEWNot numbered yetComing made-up soon'
    ])
    expect(texts($, '.connection-defra li')).toEqual(['Made-up work'])
    expect(texts($, '.connection-note')).toEqual(['A made-up note.'])
  })

  test('shows whether it runs alone, and its priority outcomes', async () => {
    const $ = await open(withData(), {
      kinds: {
        priorityOutcomeMap: [
          madeUpItem('priorityOutcomeMap', '4', { outcomes: ['Made-up time'] })
        ],
        priorityOutcome: [
          madeUpItem('priorityOutcome', 'time', {
            name: 'Made-up time',
            text: 'Take less made-up time.'
          })
        ]
      }
    })

    expect($('.curated-metadata').attr('aria-label')).toBe('Made-up details')
    expect(texts($, '.curated-metadata > div:first-child strong')).toEqual([
      'Made-up standalone'
    ])
    expect(texts($, '.curated-metadata-missions li')).toEqual([
      'Made-up timeTake less made-up time.'
    ])
  })

  test('shows how to test it, closed, with the caution marked', async () => {
    const $ = await open(
      withData({
        explore: {
          hypothesis: madeUpProse('A guess.'),
          caution: madeUpProse('Careful.')
        }
      })
    )

    expect($('.curated-explore').attr('open')).toBeUndefined()
    expect(texts($, '.curated-explore summary')).toEqual([
      'How to test the made-up idea'
    ])
    expect(texts($, '.curated-explore h3')).toEqual([
      'Made-up hypothesis',
      'Handle the made-up with care'
    ])
    expect($('.curated-explore section.is-caution h3').text()).toBe(
      'Handle the made-up with care'
    )
    expect(texts($, '.explore-body')).toEqual(['A guess.', 'Careful.'])
  })

  test('leaves out how to test it when there is nothing to show', async () => {
    const $ = await open(withData())

    expect($('.curated-explore')).toHaveLength(0)
  })

  describe('the pager', () => {
    const first = experiment(1, 'made-up-sequence')
    const middle = experiment(2, 'made-up-sequence')
    const last = experiment(3, 'made-up-sequence')
    const experiments = [first, middle, last]
    const links = ($) =>
      $('.curated-detail-pager a')
        .map((_i, el) => [
          [$(el).attr('href'), $(el).text().replace(/\s+/g, ' ').trim()]
        ])
        .get()

    test('links the experiments either side in the area', async () => {
      expect(links(await open(middle, { experiments }))).toEqual([
        [
          '/experiment/made-up-experiment-1',
          'Previous made-up experiment← Made-up experiment 1'
        ],
        [
          '/experiment/made-up-experiment-3',
          'Next made-up experimentMade-up experiment 3 →'
        ]
      ])
    })

    test('returns to the area at either end', async () => {
      expect(links(await open(first, { experiments }))[0]).toEqual([
        '/area/made-up-sequence',
        'Back to the made-up area← Made-up sequence'
      ])
      expect(links(await open(last, { experiments }))[1]).toEqual([
        '/area/made-up-sequence',
        'Back to the made-up areaMade-up sequence ↗'
      ])
    })
  })
})
