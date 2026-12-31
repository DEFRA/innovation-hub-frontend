import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpFullExperiment as experiment,
  madeUpItem,
  madeUpOriginal,
  madeUpProse,
  madeUpPublicationView
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// The made-up areas: 01 a sequence (coral) and 02 themes (yellow), whose group lists idea 3 and
// a new one
const inSequence = (id, data) => experiment(id, 'made-up-sequence', data)

describe('/publication', () => {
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

  async function open(view, url = '/publication') {
    backend.get.mockResolvedValue({ statusCode: 200, payload: view })
    const response = await server.inject({ url, auth: signedIn() })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector, context) =>
    $(selector, context)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  const pack = () =>
    madeUpPublicationView({
      experiments: [inSequence(4), inSequence(3), inSequence(12)]
    })

  test('reads the publication, the experiments and what their sheets need', async () => {
    await open(pack())

    expect(backend.get).toHaveBeenCalledWith(
      expect.stringContaining('path=%2Fpublication'),
      expect.anything()
    )
    const [url] = backend.get.mock.calls.at(-1)
    for (const name of [
      'page%2Fpublication',
      'page%2Fdiagram-evidence-stack',
      'experiment',
      'originalExperiment',
      'makeOrBreak',
      'priorityOutcomeMap',
      'priorityOutcome'
    ]) {
      expect(url).toContain(name)
    }
  })

  test('is the bare page with its own stylesheet and toolbar module', async () => {
    const $ = await open(pack())

    expect($('title').text()).toBe('Made-up publication')
    expect($('header')).toHaveLength(0)
    expect($('main').attr('class')).toBe('pub')
    expect($('main').attr('data-module')).toBe('publication-toolbar')
    expect(
      $('link[rel="stylesheet"]')
        .map((_i, el) => $(el).attr('href'))
        .get()
        .some((href) => href.includes('publication'))
    ).toBe(true)
  })

  test('has the toolbar: the way back, each area to choose, the count, and no print button without script', async () => {
    const $ = await open(pack())
    const toolbar = $('nav.pub-toolbar')

    expect(toolbar.attr('aria-label')).toBe('Made-up toolbarLabel')
    expect(toolbar.attr('data-print-text')).toBe('Made-up printButton')
    expect($('a', toolbar).attr('href')).toBe('/')
    expect($('a', toolbar).text()).toBe('Made-up backToPackLink')
    expect($('.pub-scope', toolbar).attr('role')).toBe('group')
    expect($('.pub-scope', toolbar).attr('aria-label')).toBe(
      'Made-up scopeLabel'
    )
    expect($('.pub-scope > span', toolbar).text()).toBe('Made-up scopeHeading')
    expect(
      $('.pub-scope button', toolbar)
        .map(
          (_i, el) =>
            `${$(el).text()}|${$(el).attr('name') ?? ''}=${$(el).val()}|${$(el).attr('aria-pressed')}|${$(el).attr('data-count-text')}`
        )
        .get()
    ).toEqual([
      'Made-up scopeWholePack|=|true|3 made-up pages',
      '01 Made-up sequence|area=made-up-sequence|false|3 made-up pages',
      '02 Made-up themes|area=made-up-themes|false|0 made-up pages'
    ])
    expect($('[data-publication-count]', toolbar).text()).toBe(
      '3 made-up pages'
    )
    expect($('.pub-print')).toHaveLength(0)
  })

  test('chooses through a GET form, so the choice works without script', async () => {
    const $ = await open(pack())
    const form = $('form#publication-scope')

    expect(form.attr('action')).toBe('/publication')
    expect(form.attr('method')).toBe('get')
    expect(
      $('.pub-scope button')
        .map((_i, el) => `${$(el).attr('type')} ${$(el).attr('form')}`)
        .get()
    ).toEqual(Array(3).fill('submit publication-scope'))
  })

  test('shows the whole pack: the cover, the introduction, each area and the back cover', async () => {
    const $ = await open(pack())

    expect(
      $('.pub-pages > *')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual([
      'pub-page pub-cover',
      'pub-page pub-intro',
      'pub-area-group tone-coral',
      'pub-area-group tone-yellow',
      'pub-page pub-back'
    ])
    expect($('[hidden]')).toHaveLength(0)
    expect(
      $('[data-pack-only]')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual(['pub-page pub-cover', 'pub-page pub-intro', 'pub-page pub-back'])
    expect(
      $('[data-area-id]')
        .map((_i, el) => $(el).attr('data-area-id'))
        .get()
    ).toEqual(['made-up-sequence', 'made-up-themes'])
  })

  test('dates the cover by the content, and counts the areas and experiments', async () => {
    const $ = await open(pack())
    const cover = $('.pub-cover')

    expect($('.pub-eyebrow', cover).text()).toBe(
      'Made-up pack / Made-up December 2026'
    )
    expect($('h1', cover).text()).toBe('A made-up pack')
    expect($('.pub-cover-subtitle', cover).text()).toBe(
      'A made-up standfirst for the pack.'
    )
    expect($('.pub-cover-mark', cover).attr('aria-hidden')).toBe('true')
    expect(texts($, '.pub-cover-mark span')).toEqual(['01', '02'])
    expect($('.pub-cover-note', cover).text()).toBe(
      '2 made-up areas and 3 made-up experiments.'
    )
  })

  test('introduces the pack from its landing, the section with places to start marked', async () => {
    const $ = await open(pack())
    const intro = $('.pub-intro')

    expect($('.pub-eyebrow', intro).text()).toBe('Made-up introEyebrow')
    expect($('h2.pub-title', intro).text()).toBe('Made-up introHeading')
    expect(
      $('.pub-copy', intro)
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual(['pub-copy', 'pub-copy is-idea'])
    expect(texts($, '.pub-copy h3', intro)).toEqual([
      'A made-up section',
      'Where to start'
    ])
    expect(texts($, '.pub-starts li', intro)).toEqual([
      'A made-up experiment It is made up.',
      'No page yet Also made up.'
    ])
    expect(texts($, '.pub-copy.is-idea > p', intro)).toEqual([
      'Start somewhere made up.',
      'Then stop.'
    ])
    expect($('.pub-statement', intro).text()).toBe('A made-up note.')
    expect($('.pub-back h2').text()).toBe('Made-up backCoverHeading')
  })

  test('shows one area, without the cover, introduction and back cover, when the address names it', async () => {
    const $ = await open(pack(), '/publication?area=made-up-themes')

    expect(
      $('[hidden]')
        .map((_i, el) => $(el).attr('data-area-id') ?? $(el).attr('class'))
        .get()
    ).toEqual([
      'pub-page pub-cover',
      'pub-page pub-intro',
      'made-up-sequence',
      'pub-page pub-back'
    ])
    expect(
      $('.pub-scope button[aria-pressed="true"]')
        .map((_i, el) => $(el).val())
        .get()
    ).toEqual(['made-up-themes'])
    expect($('[data-publication-count]').text()).toBe('0 made-up pages')
  })

  test('shows the whole pack when the address names no area of the pack', async () => {
    const $ = await open(pack(), '/publication?area=not-an-area')

    expect($('[hidden]')).toHaveLength(0)
    expect($('.pub-scope button[aria-pressed="true"]').text()).toBe(
      'Made-up scopeWholePack'
    )
  })

  test('opens an area with its experiments by number, and a themed one with its groups', async () => {
    const $ = await open(
      madeUpPublicationView({
        experiments: [inSequence(4), inSequence(3)]
      })
    )
    const [sequence, themes] = $('.pub-area-group').toArray()

    const opener = $('.pub-area', sequence).first()
    expect(opener.attr('class')).toBe('pub-page pub-area is-wash')
    expect($('.pub-hero .pub-eyebrow', opener).text()).toBe('A made-up eyebrow')
    expect($('.pub-hero h2', opener).text()).toBe('Made-up sequence')
    // Run together, as today's print shows it
    expect(texts($, '.pub-standfirst', opener)).toEqual([
      'A made-up standfirst. And a second paragraph.'
    ])
    expect($('.pub-bignum', opener).text()).toBe('01')
    expect(
      $('.pub-group > .pub-copy', opener)
        .map(
          (_i, el) =>
            `${$(el).attr('class')}|${$('h3', el).text()}|${$('h4', el).text()}|${$('p', el).text()}`
        )
        .get()
    ).toEqual([
      'pub-copy is-evidence|03|Made-up experiment 3|Made-up note 3.',
      'pub-copy is-evidence|04|Made-up experiment 4|Made-up note 4.'
    ])

    expect($('.pub-group-title', themes).text()).toBe('A made-up group')
    expect($('.pub-group-note', themes).text()).toBe('Made up.')
    expect(
      $('.pub-group .pub-copy', themes)
        .map(
          (_i, el) =>
            `${$('h3', el).text()}|${$('h4', el).text()}|${$('.pub-soon', el).text()}`
        )
        .get()
    ).toEqual([
      '03|A made-up entry|',
      'Made-up new|No page yet|Made-up comingSoonText'
    ])
  })

  test('prints each experiment once, under the first area that lists it', async () => {
    const $ = await open(
      madeUpPublicationView({ experiments: [inSequence(3)] })
    )

    expect(
      $('.pub-area-group')
        .map((_i, el) => $('[data-experiment]', el).length)
        .get()
    ).toEqual([1, 0])
  })

  test('continues a themed area’s later groups on a sheet of their own', async () => {
    const view = madeUpPublicationView()
    const themes = view.kinds.area[1]
    view.kinds.area[1] = {
      ...themes,
      data: {
        ...themes.data,
        groups: [
          ...themes.data.groups,
          {
            name: 'A later made-up group',
            note: 'Later.',
            entries: [{ title: 'Later still', line: 'Made up.' }]
          }
        ]
      }
    }
    const $ = await open(view)
    const sheets = $('[data-area-id="made-up-themes"] .pub-area')

    expect(sheets).toHaveLength(2)
    expect($('.pub-cont-head .pub-eyebrow', sheets[1]).text()).toBe(
      'Made-up themes / made-up continued'
    )
    expect(texts($, '.pub-group-title', sheets[1])).toEqual([
      'A later made-up group'
    ])
  })

  describe('an experiment’s sheets', () => {
    const outcomes = {
      priorityOutcomeMap: [
        madeUpItem('priorityOutcomeMap', '4', {
          outcomes: ['Made-up speed', 'Made-up care']
        })
      ],
      priorityOutcome: [
        madeUpItem('priorityOutcome', 'speed', {
          name: 'Made-up speed',
          text: 'Faster, made up.'
        }),
        madeUpItem('priorityOutcome', 'care', {
          name: 'Made-up care',
          text: 'Kinder, made up.'
        })
      ]
    }

    async function sheetsOf(data, kinds = {}) {
      const $ = await open(
        madeUpPublicationView({
          experiments: [inSequence(4, data)],
          kinds: { ...outcomes, ...kinds }
        })
      )
      return { $, sheets: $('[data-area-id="made-up-sequence"] .pub-exp') }
    }

    test('opens on the area’s colour with the idea, and continues with how to test it', async () => {
      const { $, sheets } = await sheetsOf({
        role: 'wildcard',
        theIdea: madeUpProse('A made-up idea.', 'A note on it.'),
        explore: {
          hypothesis: madeUpProse('If made up,', 'then made up.')
        }
      })
      const [first, second] = sheets.toArray()

      expect(sheets).toHaveLength(2)
      expect($(first).attr('class')).toBe('pub-page pub-exp is-wash')
      expect($(first).attr('data-experiment')).toBe('4')
      expect($('.pub-hero .pub-eyebrow', first).text()).toBe(
        'Made-up experiment 04'
      )
      expect($('.pub-stamp', first).text()).toBe('Made-up wildCardStamp')
      expect($('.pub-hero h2', first).text()).toBe('Made-up experiment 4')
      expect($('.pub-standfirst', first).text()).toBe('Made-up note 4.')
      expect($('.pub-bignum', first).text()).toBe('04')
      expect($('.pub-illustration', first).attr('class')).toBe(
        'pub-illustration is-right'
      )
      expect($('.pub-illustration img', first).attr('src')).toBe(
        '/media/drawing-4.svg'
      )
      expect($('.pub-illustration img', first).attr('alt')).toBe(
        'A made-up drawing of Made-up experiment 4'
      )
      expect(
        $('.pub-strip > div', first)
          .map((_i, el) => `${$('dt', el).text()}=${$('dd', el).text()}`)
          .get()
      ).toEqual([
        'Made-up runAloneLabel=Made-up standaloneText',
        'Made-up priorityOutcomesLabel=Made-up speed / Made-up care'
      ])
      expect($('.pub-copy.is-idea h3', first).text()).toBe(
        'Made-up ideaHeading'
      )
      expect($('.pub-copy.is-idea .pub-lead', first).text()).toBe(
        'A made-up idea.'
      )
      expect(texts($, '.pub-notes li', first)).toEqual(['A note on it.'])
      expect($('.pub-copy.is-hypothesis .pub-lead', first).text()).toBe(
        'If made up, then made up.'
      )

      expect($(second).attr('class')).toBe('pub-page pub-exp pub-cont')
      expect($('.pub-cont-head .pub-eyebrow', second).text()).toBe(
        'Made-up experiment 04 / continued'
      )
      expect($('.pub-cont-head h2', second).text()).toBe('Made-up experiment 4')
    })

    test('leaves out what an experiment does not have', async () => {
      const { $, sheets } = await sheetsOf({ id: 3 })
      const [first, second] = sheets.toArray()

      expect($('.pub-stamp', first)).toHaveLength(0)
      expect($('.pub-illustration', first).attr('class')).toBe(
        'pub-illustration'
      )
      expect($('.pub-notes', first)).toHaveLength(0)
      expect($('.is-hypothesis', first)).toHaveLength(0)
      // A card with no priority outcomes, as a new card has none
      expect(texts($, '.pub-strip dt', first)).toEqual([
        'Made-up runAloneLabel'
      ])
      const fits = $('.pub-copy', second).filter(
        (_i, el) => $('h3', el).text() === 'Made-up whereItFitsHeading'
      )
      expect($('ul', fits)).toHaveLength(0)
      expect($('.pub-diagram', second)).toHaveLength(0)
      expect(texts($, '.pub-copy > h3', second)).toEqual([
        'Made-up problemHeading',
        'Made-up evidenceHeading',
        'Made-up benefitsHeading',
        'Made-up exampleHeading',
        'Made-up smallestHeading',
        'Made-up connectionsHeading',
        'Made-up whereItFitsHeading'
      ])
    })

    test('shows the problem, the evidence, the benefits and the rest of how to test it', async () => {
      const { $, sheets } = await sheetsOf({
        problem: madeUpProse('A made-up problem.', 'More of it.'),
        evidence: {
          who: 'Made-up people.',
          narrative: madeUpProse('What they made up.'),
          quotes: [
            { text: 'A made-up quote', role: 'A made-up role' },
            { text: 'An unnamed one' }
          ],
          gap: 'Nobody yet.'
        },
        value: {
          where: 'Made-up places',
          whereNote: 'Anywhere made up.',
          who: 'Made-up people.',
          what: 'Made-up things.',
          howMuch: 'A made-up amount.',
          stats: [{ figure: '9', label: 'made-up things' }],
          points: ['A made-up point']
        },
        explore: {
          howItCouldWork: madeUpProse('Made up, step by step.'),
          aiRole: madeUpProse('Made-up AI.'),
          stillToLearn: madeUpProse('Much, made up.'),
          caution: madeUpProse('Careful, made up.')
        },
        smallestExperiment: {
          first: 'Try something made up.',
          detail: madeUpProse('In made-up detail.')
        },
        connectedIdeas: {
          inPack: [{ idea: 3, title: 'Made-up three' }, { title: 'Unwritten' }],
          defraWork: ['Made-up work'],
          note: 'A made-up connection note.'
        },
        meta: { standalone: false, standaloneNote: 'Needs another.' }
      })
      const second = sheets[1]
      const box = (title) =>
        $('.pub-copy', second).filter((_i, el) => $('h3', el).text() === title)

      expect($('.pub-lead', box('Made-up problemHeading')).text()).toBe(
        'A made-up problem.'
      )
      expect(
        texts($, 'p:not(.pub-lead)', box('Made-up problemHeading'))
      ).toEqual(['More of it.'])

      const evidence = box('Made-up evidenceHeading')
      expect(evidence.attr('class')).toBe('pub-copy is-evidence')
      expect($('.pub-lead', evidence).text()).toBe('Made-up people.')
      expect(texts($, '.pub-prose p', evidence)).toEqual(['What they made up.'])
      expect(
        $('blockquote', evidence)
          .map((_i, el) => `${$('p', el).text()}|${$('footer', el).text()}`)
          .get()
      ).toEqual(['“A made-up quote”|A made-up role', '“An unnamed one”|'])
      expect(texts($, '.pub-gap', evidence)).toEqual([
        'Made-up evidenceGapLabel Nobody yet.'
      ])

      const benefits = box('Made-up benefitsHeading')
      expect(
        $('.pub-facts > div', benefits)
          .map((_i, el) => `${$('dt', el).text()}=${$('dd', el).html()}`)
          .get()
      ).toEqual([
        'Made-up whereLabel=Made-up places<small>Anywhere made up.</small>',
        'Made-up whoLabel=Made-up people.',
        'Made-up whatLabel=Made-up things.',
        'Made-up whyLabel=A made-up amount.'
      ])
      expect($('.pub-small', benefits).text()).toBe('Made-up statsContextNote')
      expect($('.pub-stats li', benefits).html()).toBe(
        '<strong>9</strong><span>made-up things</span>'
      )
      expect(texts($, 'ul:not(.pub-stats) li', benefits)).toEqual([
        'A made-up point'
      ])

      expect(
        texts($, '.pub-prose', box('Made-up howItCouldWorkHeading'))
      ).toEqual(['Made up, step by step.'])
      expect(
        texts($, '.pub-prose', box('Made-up aiOpportunityHeading'))
      ).toEqual(['Made-up AI.'])
      const smallest = box('Made-up smallestHeading')
      expect(smallest.attr('class')).toBe('pub-copy is-test')
      expect($('.pub-lead', smallest).text()).toBe('Try something made up.')
      expect(texts($, '.pub-prose', smallest)).toEqual(['In made-up detail.'])
      expect($('.pub-question-box', smallest)).toHaveLength(0)
      expect(
        texts($, '.pub-prose', box('Made-up stillToLearnHeading'))
      ).toEqual(['Much, made up.'])
      expect(box('Made-up cautionHeading').attr('class')).toBe(
        'pub-copy is-test'
      )

      const connections = box('Made-up connectionsHeading')
      expect(texts($, 'li', connections)).toEqual([
        '03 · Made-up three',
        'MADE-UP NEW · Unwritten',
        'Made-up work'
      ])
      expect($('.pub-small', connections).text()).toBe(
        'A made-up connection note.'
      )

      const fits = box('Made-up whereItFitsHeading')
      expect(texts($, 'p', fits)).toEqual([
        'Made-up whereItFitsNotStandalone Needs another.'
      ])
      expect(texts($, 'li', fits)).toEqual([
        'Made-up speed: Faster, made up.',
        'Made-up care: Kinder, made up.'
      ])
    })

    test('asks its make-or-break question with its smallest experiment', async () => {
      const { $, sheets } = await sheetsOf(
        {},
        {
          makeOrBreak: [
            madeUpItem('makeOrBreak', '4', {
              question: 'Is it made up?',
              why: 'Everything is.',
              stopIf: 'It is real.'
            })
          ]
        }
      )
      const box = $('.pub-question-box', sheets[1])

      expect($('h4', box).text()).toBe('Made-up makeOrBreakHeading')
      expect($('.pub-lead', box).text()).toBe('Is it made up?')
      expect(texts($, 'p:not(.pub-lead)', box)).toEqual([
        'Made-up whyFirstLabel Everything is.',
        'Made-up stopIfLabel It is real.'
      ])
    })

    test('uses its own print headings where it has them', async () => {
      const { $, sheets } = await sheetsOf({
        printHeadings: {
          why: 'Made-up start',
          howItCouldWork: 'Made-up run',
          stillToLearn: 'Made-up gaps',
          caution: 'Made-up checks',
          smallest: 'Two made-up tests'
        },
        explore: {
          howItCouldWork: madeUpProse('Run.'),
          stillToLearn: madeUpProse('Gaps.'),
          caution: madeUpProse('Checks.')
        }
      })

      expect(texts($, '.pub-facts dt', sheets[1]).at(-1)).toBe('Made-up start')
      expect(texts($, '.pub-copy > h3', sheets[1])).toEqual([
        'Made-up problemHeading',
        'Made-up evidenceHeading',
        'Made-up benefitsHeading',
        'Made-up run',
        'Made-up exampleHeading',
        'Two made-up tests',
        'Made-up gaps',
        'Made-up checks',
        'Made-up connectionsHeading',
        'Made-up whereItFitsHeading'
      ])
    })

    test('writes out its idea’s cards and its smallest experiment’s steps as paragraphs', async () => {
      const cards = [
        { heading: 'First', body: 'Made up.' },
        { heading: 'Second', body: 'Made up too.' }
      ]
      const linesFor = async (style) => {
        const { $, sheets } = await sheetsOf({
          ideaCards: { style, title: 'Made-up cards', cards }
        })
        return texts($, '.pub-notes li', sheets[0])
      }

      expect(await linesFor('phases')).toEqual([
        'Made-up phase one: First. Made up.',
        'Made-up phase two: Second. Made up too.'
      ])
      expect(await linesFor('aims')).toEqual([
        'Made-up mission one: First. Made up.',
        'Made-up mission two: Second. Made up too.'
      ])
      expect(await linesFor('parts')).toEqual([
        'First, made up. Made up.',
        'Second, made up. Made up too.'
      ])

      const { $, sheets } = await sheetsOf({
        smallestExperiment: {
          first: 'Try it.',
          steps: {
            intro: ['Before the steps.'],
            cards,
            condition: ['Go on if it works.', 'Then decide.']
          }
        }
      })
      expect(texts($, '.pub-copy.is-test .pub-prose p', sheets[1])).toEqual([
        'Before the steps.',
        'Made-up phase one: First. Made up.',
        'Made-up phase two: Second. Made up too.',
        'Go on if it works.',
        'Then decide.'
      ])
    })

    test('leaves the videos, breaks and diagrams out of its prose', async () => {
      const { $, sheets } = await sheetsOf({
        explore: {
          howItCouldWork: [
            ...madeUpProse('Before.'),
            { type: 'video', media: 'media/assets/made-up.mp4' },
            { type: 'break' },
            { type: 'diagram', name: 'evidence-stack' },
            ...madeUpProse('After.')
          ]
        }
      })

      expect(
        texts($, '.pub-cols .pub-copy:nth-child(2) .pub-prose > *', sheets[1])
      ).toEqual(['Before.', 'After.'])
      expect(
        $('video, .example-break, .pub-prose .evidence-stack', sheets[1])
      ).toHaveLength(0)
    })

    test('draws its example’s drawing, or the diagram above it, at the top of its second sheet', async () => {
      const drawn = async (example) => {
        const { $, sheets } = await sheetsOf({
          example: {
            illustration: 'media/illustrations/made-up-4.svg',
            scene: madeUpProse('A scene.'),
            ...example
          }
        })
        return $('.pub-diagram', sheets[1])
      }

      expect((await drawn({ drawing: 'assembly-line-api' })).text()).toContain(
        'Made-up'
      )
      expect(
        (await drawn({ diagramAbove: 'evidence-stack' })).text()
      ).toContain('From made-up foundation to answers')
      expect(await drawn({ diagramBelow: 'proactive-funding' })).toHaveLength(0)
    })

    describe('its example', () => {
      const parts = async (data, kinds) => {
        const { $, sheets } = await sheetsOf(data, kinds)
        return $('.pub-copy.is-scenario .pub-example', sheets[1])
          .map(
            (_i, el) =>
              `${$('h4', el).text()}|${$('.pub-prose', el).text().trim()}|${$('.pub-outcome', el).text()}`
          )
          .get()
      }
      const scene = (text) => madeUpProse(text)

      test('is its own scene', async () => {
        expect(
          await parts({
            exampleStyle: 'canvas',
            example: {
              illustration: 'media/illustrations/made-up-4.svg',
              scene: scene('Its own scene.')
            }
          })
        ).toEqual(['|Its own scene.|'])
      })

      test('is each perspective’s scene, labelled', async () => {
        expect(
          await parts({
            exampleStyle: 'canvas',
            example: {
              illustration: 'media/illustrations/made-up-4.svg',
              scene: scene('Unused.'),
              variants: [
                { id: 1, label: 'One view', scene: scene('From one side.') }
              ]
            }
          })
        ).toEqual(['One view|From one side.|'])
      })

      test('is the original idea’s example', async () => {
        expect(
          await parts(
            { exampleStyle: 'original' },
            {
              originalExperiment: [
                madeUpOriginal(4, { example: scene('The original example.') })
              ]
            }
          )
        ).toEqual(['|The original example.|'])
      })

      test('is the original idea’s example in each domain, with what it would achieve', async () => {
        const expression = (text) => ({
          example: scene(text),
          domainValue: `${text} achieved`
        })
        expect(
          await parts(
            { exampleStyle: 'domains' },
            {
              originalExperiment: [
                madeUpOriginal(4, {
                  domainExpressions: {
                    defaultDomain: 'trade',
                    expressions: {
                      trade: expression('Traded'),
                      farming: expression('Farmed')
                    }
                  }
                })
              ]
            }
          )
        ).toEqual([
          'Made-up exampleDomainFarming|Farmed|Made-up exampleOutcomeLabel Farmed achieved',
          'Made-up exampleDomainTrade|Traded|Made-up exampleOutcomeLabel Traded achieved'
        ])
      })

      test('is each perspective’s farming example from its original idea', async () => {
        const farming = (id) =>
          madeUpOriginal(id, {
            domainExpressions: {
              defaultDomain: 'farming',
              expressions: {
                farming: {
                  example: scene(`Farmed ${id}.`),
                  domainValue: `Grown ${id}.`
                }
              }
            }
          })
        expect(
          await parts(
            {
              exampleStyle: 'canvas-farming',
              example: {
                illustration: 'media/illustrations/made-up-4.svg',
                scene: scene('Unused.'),
                variants: [
                  { id: 1, label: 'View one', scene: scene('Unused.') },
                  { id: 2, label: 'View two', scene: scene('Unused.') }
                ]
              }
            },
            { originalExperiment: [farming(1), farming(2)] }
          )
        ).toEqual([
          'View one|Farmed 1.|Made-up exampleOutcomeLabel Grown 1.',
          'View two|Farmed 2.|Made-up exampleOutcomeLabel Grown 2.'
        ])
      })
    })

    test('fills its copy’s year from the content’s date', async () => {
      const { $, sheets } = await sheetsOf({
        exampleStyle: 'scene',
        example: {
          illustration: 'media/illustrations/made-up-4.svg',
          scene: madeUpProse('In {{currentYear}}.')
        }
      })

      expect($('.pub-example .pub-prose', sheets[1]).text().trim()).toBe(
        'In 2026.'
      )
    })
  })
})
