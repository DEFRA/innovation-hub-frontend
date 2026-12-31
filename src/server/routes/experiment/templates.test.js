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
      '05A made-up example',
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
              condition: ['Go on if it works.', 'Then decide.']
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
      // Its closing paragraphs run together under the cards, as today
      expect(texts($, '.flip-front .agent-phase-condition')).toEqual([
        'Go on if it works. Then decide.'
      ])
      expect(texts($, '.flip-back .flip-question')).toEqual(['Would it work?'])
      expect(texts($, '.flip-back dl div')).toEqual([
        'Why it comes first, made upNothing else matters.',
        'Stop if, made upIt does not.'
      ])
      expect(texts($, '.flip-index')).toEqual(['04', '04'])
      expect(texts($, '.flip-turn')).toEqual(['Turn over', 'Turn back'])
      expect($('.flip-turn').first().attr('aria-label')).toBe(
        'Turn over: show the made-up question'
      )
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

  test('leaves out the priority outcomes when it has none, as a new card has none', async () => {
    const $ = await open(withData(), {
      kinds: { priorityOutcomeMap: [], priorityOutcome: [] }
    })

    expect(texts($, '.curated-metadata > div:first-child strong')).toEqual([
      'Made-up standalone'
    ])
    expect($('.curated-metadata-missions')).toHaveLength(0)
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

describe('the experiment page’s example', () => {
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

  const withExample = (style, example) => {
    const page = experiment(4, 'made-up-sequence', {
      exampleStyle: style,
      example: { illustration: 'media/illustrations/made-up-4.svg', ...example }
    })
    page.media['media/assets/made-up.mp4'] = '/media/made-up.mp4'
    page.media['media/assets/made-up.vtt'] = '/media/made-up.vtt'
    return page
  }

  const flow = {
    caption: 'A made-up flow',
    description: 'Made-up steps',
    steps: ['First', 'Result'],
    stepDetails: ['One.', 'Two.']
  }

  test('shows a scene as a narrative in its card, with a silent video last', async () => {
    const $ = await open(
      withExample('scene', {
        scene: madeUpProse('A scene.'),
        video: { media: 'media/assets/made-up.mp4' }
      })
    )

    expect($('.curated-scenario .scenario-section').attr('class')).toBe(
      'scenario-section'
    )
    const narrative = $('.scenario-card > .example-narrative')
    expect(texts($, narrative.find('p'))).toEqual(['A scene.'])
    expect(narrative.children().last().is('figure.example-video-frame')).toBe(
      true
    )
    expect(narrative.find('video').attr('aria-label')).toBe(
      'A silent made-up animation of Made-up experiment 4'
    )
  })

  test('shows the original experiment’s example, its video from its own media', async () => {
    const original = madeUpItem(
      'originalExperiment',
      '04-made-up',
      {
        id: 4,
        example: [
          ...madeUpProse('Original 4.'),
          { type: 'video', media: 'media/assets/original.mp4' }
        ]
      },
      { 'media/assets/original.mp4': '/media/original-4.mp4' }
    )
    const $ = await open(withExample('original', {}), {
      kinds: { originalExperiment: [original] }
    })

    expect(texts($, '.scenario-card > .example-narrative > p')).toEqual([
      'Original 4.'
    ])
    expect($('.scenario-card video source').attr('src')).toBe(
      '/media/original-4.mp4'
    )
  })

  test('shows each domain’s example in a tab panel, the default selected and the rest hidden', async () => {
    const original = madeUpItem('originalExperiment', '04-made-up', {
      id: 4,
      example: madeUpProse('Not shown.'),
      domainExpressions: {
        defaultDomain: 'wce',
        expressions: {
          farming: { evidenceState: 'x', example: madeUpProse('Farming.') },
          wce: {
            evidenceState: 'x',
            example: madeUpProse('Waste.'),
            domainValue: 'Less waste.'
          }
        }
      }
    })
    const $ = await open(withExample('domains', {}), {
      kinds: { originalExperiment: [original] }
    })

    expect(texts($, '.example-scene-label')).toEqual([
      'What this could look like, made up'
    ])
    const tablist = $('[role=tablist]')
    expect(tablist.attr('aria-label')).toBe('Made-up domains')
    expect(tablist.attr('data-module')).toBe('tabs')
    expect(
      tablist
        .find('[role=tab]')
        .map((_i, el) => [
          [
            $(el).text(),
            $(el).attr('aria-selected'),
            $(el).attr('tabindex'),
            $(el).attr('aria-controls')
          ]
        ])
        .get()
    ).toEqual([
      ['Made-up farming', 'false', '-1', 'domain-4-panel-farming'],
      ['Made-up waste', 'true', '0', 'domain-4-panel-wce']
    ])
    expect($('#domain-4-panel-farming').attr('hidden')).toBe('hidden')
    expect($('#domain-4-panel-wce').attr('hidden')).toBeUndefined()
    expect($('#domain-4-panel-wce').attr('aria-labelledby')).toBe(
      'domain-4-wce'
    )
    expect(texts($, '[role=tabpanel] p:not(.tab-panel-label)')).toEqual([
      'Farming.',
      'Waste.'
    ])
    // Each panel's name, for a reader without JavaScript, who sees no tabs, just before the
    // panel, which keeps its own first child
    expect(
      $('[role=tabpanel]')
        .map((_i, el) => $(el).prev('.tab-panel-label').text())
        .get()
    ).toEqual(['Made-up farming', 'Made-up waste'])
    expect($('[role=tabpanel] .tab-panel-label')).toHaveLength(0)
    expect($('.tab-panel-label').attr('aria-hidden')).toBe('true')
    const value = $('.domain-value')
    expect(value.attr('data-tab-panel')).toBe('domain-4-panel-wce')
    expect(texts($, '.domain-value')).toEqual(['Made-up outcomeLess waste.'])
  })

  test('lays a canvas out with its flow, its scene and a narrated video above the scene', async () => {
    const $ = await open(
      withExample('canvas', {
        scene: madeUpProse('A scene.'),
        diagram: flow,
        video: {
          media: 'media/assets/made-up.mp4',
          captions: 'media/assets/made-up.vtt',
          placement: 'above-scene',
          narration: { label: 'A made-up demo', caption: 'Made up, 1 min.' }
        }
      })
    )

    const canvas = $('.curated-example > .example-canvas')
    expect(canvas.attr('class')).toBe('example-canvas is-policy-example')
    expect(
      canvas
        .children()
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual([
      'example-system-diagram',
      'example-video-frame is-narrated',
      'example-scene'
    ])
    expect(texts($, '.example-system-diagram figcaption')).toEqual([
      'A made-up flow'
    ])
    expect($('.example-diagram-track').attr('aria-label')).toBe('Made-up steps')
    expect(texts($, '.example-diagram-node')).toEqual([
      '01 FirstOne. →',
      '02 ResultTwo.'
    ])
    expect($('.example-diagram-node').last().attr('class')).toBe(
      'example-diagram-node is-result'
    )
    expect($('.example-diagram-illustration img').attr('alt')).toBe(
      'A made-up drawing of Made-up experiment 4'
    )
    const video = $('.is-narrated video')
    expect(video.attr('controls')).toBeDefined()
    expect(video.attr('loop')).toBeUndefined()
    expect(video.attr('aria-label')).toBe('A made-up demo')
    expect($('.is-narrated track').attr('src')).toBe('/media/made-up.vtt')
    expect($('.is-narrated track').attr('label')).toBe('Made-up English')
    expect(texts($, '.is-narrated figcaption')).toEqual(['Made up, 1 min.'])
    const scene = $('.example-scene')
    expect(scene.attr('id')).toBe('variant-panel-4')
    expect(scene.attr('role')).toBeUndefined()
    expect(texts($, '.example-scene .eyebrow')).toEqual([
      'What this could look like, made up'
    ])
    expect(texts($, '.example-scene .example-narrative')).toEqual(['A scene.'])
  })

  test('puts a canvas’s video after it when the video has no place in it', async () => {
    const $ = await open(
      withExample('canvas', {
        scene: madeUpProse('A scene.'),
        video: { media: 'media/assets/made-up.mp4' }
      })
    )

    expect(
      $('.curated-example > .example-canvas + .example-video-frame')
    ).toHaveLength(1)
  })

  test('gives a canvas’s perspectives tabs, each with its own flow and scene', async () => {
    const view = (id, extra = {}) => ({
      id,
      label: `View ${id}`,
      scene: madeUpProse(`Scene ${id}.`),
      illustration: 'media/illustrations/made-up-4.svg',
      ...extra
    })
    const page = withExample('canvas', {
      diagram: flow,
      variants: [
        view(5),
        view(6, { diagram: { ...flow, caption: 'Its own flow' }, linksTo: 7 })
      ]
    })
    const $ = await open(page, {
      experiments: [page, experiment(7, 'made-up-themes')]
    })

    expect($('.curated-example > [role=tablist]').attr('aria-label')).toBe(
      'Made-up perspectives'
    )
    expect(texts($, '[role=tab]')).toEqual(['View 5', 'View 6'])
    expect(
      $('.example-system-diagram')
        .map((_i, el) => [[$(el).attr('data-tab-panel'), $(el).attr('hidden')]])
        .get()
    ).toEqual([
      ['variant-4-panel-5', undefined],
      ['variant-4-panel-6', 'hidden']
    ])
    expect(
      $('.example-scene')
        .map((_i, el) => [
          [
            $(el).attr('role'),
            $(el).attr('aria-labelledby'),
            $(el).attr('hidden')
          ]
        ])
        .get()
    ).toEqual([
      ['tabpanel', 'variant-4-5', undefined],
      ['tabpanel', 'variant-4-6', 'hidden']
    ])
    expect($('#variant-4-panel-6 a').attr('href')).toBe(
      '/experiment/made-up-experiment-7'
    )
    expect($('#variant-4-panel-6 a').text()).toBe(
      'Open made-up experiment 07 →'
    )
  })

  test('draws the concept screens the canvas names, above its scene', async () => {
    const $ = await open(
      withExample('canvas', {
        scene: madeUpProse('A scene.'),
        screens: 'delivery-passport'
      })
    )

    const canvas = $('.example-canvas')
    expect(canvas.find('> section.dp-carousel')).toHaveLength(1)
    expect(canvas.find('.dp-slide')).toHaveLength(7)
    expect(
      canvas.find('section.dp-carousel').nextAll('.example-scene')
    ).toHaveLength(1)
  })

  test('draws the diagrams the example names: above its card, in its canvas, and after it', async () => {
    const view = (id) => ({
      id,
      label: `View ${id}`,
      scene: madeUpProse(`Scene ${id}.`),
      illustration: 'media/illustrations/made-up-4.svg'
    })
    const $ = await open(
      withExample('canvas', {
        drawing: 'inquiry-stack',
        tabsAfterDrawing: true,
        variants: [view(5), view(6)],
        diagramAbove: 'evidence-stack',
        diagramBelow: 'prevent-reconcile'
      })
    )

    expect($('.scenario-section').attr('class')).toBe(
      'scenario-section has-stack-diagram'
    )
    expect($('.scenario-section > figure').attr('class')).toBe(
      'evidence-stack-diagram'
    )
    const canvas = $('.example-canvas')
    expect(canvas.attr('class')).toBe(
      'example-canvas is-policy-example has-inquiry-stack'
    )
    expect(
      canvas
        .children()
        .map((_i, el) => $(el).attr('class'))
        .get()
        .slice(0, 2)
    ).toEqual([
      'evidence-stack-diagram inquiry-stack-diagram',
      'domain-selector is-after-diagram'
    ])
    expect($('.scenario-card > figure.prevent-reconcile-diagram')).toHaveLength(
      1
    )
  })

  test('fails the page for a diagram that is not built, rather than leave a gap', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpExperimentView(
        withExample('scene', {
          scene: madeUpProse('A scene.'),
          diagramBelow: 'not-a-diagram'
        })
      )
    })

    const response = await server.inject({
      url: '/experiment/made-up-experiment-4',
      auth: signedIn()
    })

    expect(response.statusCode).toBe(500)
  })
})
