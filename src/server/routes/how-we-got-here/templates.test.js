import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import { madeUpItem, madeUpView } from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// Made-up copy for the names the template asks for
const text = {
  metaTitle: 'How it was made up',
  metaDescription: 'A made-up description',
  heroTag: 'Made-up draft',
  heroTitle: 'How it was made up',
  heroLede: 'From {{ideaCount}} made-up ideas to a few.',
  funnelHeading: 'How we narrowed {{ideaCount}} made-up ideas',
  funnelLabels: [
    'made-up ideas',
    'made-up set aside',
    'to score, from the other {{shortlistedCount}}'
  ],
  railNavLabel: 'Made-up chapters',
  railLabel: 'Made-up contents',
  railPosition: '· {{chapterNumber}} of {{chapterCount}}',
  nextLinkLabel: 'Made-up next',
  iipHeading: 'What a made-up IIP is',
  socialValueKicker: 'Not the made-up fund',
  driversHeading: 'Why it must be made up',
  driversSource: 'From a made-up strategy.',
  outcomesHeading: 'Made-up outcomes',
  equationLabel: 'Made-up S plus E plus R equals impact.',
  criterionLetters: ['S', 'E', 'R', 'D'],
  criterionShortNames: ['Made-up S', 'Made-up E', 'Made-up R', 'Made-up D'],
  equationResult: 'Made-up impact',
  impactScale: 'out of 9',
  deliverabilityScale: 'out of 3',
  criterionScaleLabel: 'Made-up scores',
  criterionLookForLabel: 'Look for, made up',
  screeningCheckLabel: 'Made-up check {{checkNumber}}',
  screeningIfLabel: 'If {{setAsideIf}}',
  screeningThenLabel: 'Made-up then',
  screeningCombineHeading: 'Made-up combine',
  screeningScoreHeading: 'Made-up score',
  screeningScoreText: 'Made-up scoring.',
  screeningNote: 'A made-up note.',
  splitBarLabel:
    '{{segments}}, of {{ideaCount}} ideas. {{keptCount}} kept became {{scoredCount}}.',
  splitBarSegmentLabel: '{{reason}}: {{count}}',
  splitBarKeptLabel: 'Made-up kept',
  splitBarStepCount: '{{keptCount}} → {{scoredCount}}',
  splitBarStepText: 'Grouped into {{scoredCount}}.',
  setAsideHeading: 'Made-up set aside',
  combinedHeading: 'Made-up combined',
  mergedSummary: 'Made-up merges',
  mergedItem: '{{mergedIdea}} is part of {{intoIdea}}. {{why}}',
  ideaLinkText: '#{{ideaId}} {{ideaTitle}}',
  ideaChipText: '#{{ideaId}}',
  scoringIntro: 'Scored on {{workshopLabel}}.',
  scoringNotesSummary: 'Made-up notes',
  matrixLabel: 'A made-up chart. {{description}}',
  matrixItemDescription:
    '#{{marker}} {{label}}: {{impact}}, {{deliverability}}, {{quadrant}}.',
  matrixImpactAxis: 'Made-up impact',
  matrixDeliverabilityAxis: 'Made-up deliverability',
  matrixLegendKey: 'Made-up key.',
  matrixLegendIdeaHeading: 'Made-up idea',
  scoresLabel: 'S {{s}}, E {{e}}, R {{r}}, D {{d}}',
  onTheLineLabel: 'Made-up line',
  ledgerHeadings: ['Made-up canvas', 'Made-up idea', 'Made-up landing'],
  canvasValueHeading: 'Made-up value',
  canvasScopeHeading: 'Made-up scope',
  canvasConstraintsHeading: 'Made-up constraints',
  canvasSessionNotesHeading: 'Made-up session',
  canvasIdeasLabel: 'Made-up ideas:'
}

const chapter = (id, number) => ({
  id,
  number,
  title: `Made-up ${id}`,
  short: `Short ${id}`,
  takeaway: `A made-up takeaway for ${id}.`
})

const investment = madeUpItem('investment', 'investment', {
  status: { workshopLabel: 'a made-up day' },
  chapters: [
    chapter('why', '01'),
    chapter('criteria', '02'),
    chapter('screening', '03'),
    chapter('set-aside', '04'),
    chapter('scoring', '05'),
    chapter('canvases', '06'),
    chapter('recommendations', '07')
  ],
  whatIsAnIip: ['A made-up IIP.'],
  socialValueNote: 'A made-up fund.',
  modernisationDrivers: ['A made-up driver', 'Another'],
  criteria: [
    {
      key: 's',
      letter: 'S',
      name: 'Made-up value',
      axis: 'Impact',
      question: 'Is it made up?',
      scale: [{ score: 1, text: 'A little' }],
      lookFor: 'Made-up signs.'
    }
  ],
  criteriaAgreement: 'Agreed, made up.',
  screeningChecks: [
    {
      question: 'Is it made up?',
      detail: 'Made-up detail.',
      setAsideIf: 'NOT',
      then: 'Set aside.'
    }
  ],
  consolidateStep: 'Made-up combining.',
  setAsideReasons: [
    { key: 'in-flight', name: 'Made-up in flight', explainer: 'Started.' },
    { key: 'unused', name: 'Made-up unused', explainer: 'Nobody.' },
    { key: 'not-now', name: 'Made-up not now', explainer: 'Later.' }
  ],
  quadrants: {
    'strategic-bet': { name: 'Made-up bets', position: 'High, hard' },
    'quick-win': { name: 'Made-up wins', position: 'High, easy' },
    'not-now': { name: 'Made-up not now', position: 'Low, hard' },
    'fill-in': { name: 'Made-up fill-ins', position: 'Low, easy' }
  },
  recommendations: []
})

const experiment = (id) =>
  madeUpItem('experiment', `made-up-${id}`, { id, title: `Made-up ${id}` })

const canvas = (key, data) =>
  madeUpItem('canvas', key, {
    name: `Made-up ${key}`,
    idea: `The ${key} idea.`,
    value: 'Made-up value.',
    scope: 'Made-up scope.',
    constraints: 'Made-up constraints.',
    ...data
  })

const scored = (key, data) =>
  madeUpItem('scoredItem', key, { label: `Made-up ${key}`, ...data })

const kinds = {
  experiment: [1, 2, 3, 4, 5].map(experiment),
  priorityOutcome: [
    madeUpItem('priorityOutcome', 'made-up-outcome', {
      name: 'A made-up outcome',
      text: 'Made-up text.'
    })
  ],
  canvas: [
    canvas('toolkit', {
      ideas: [1, 2],
      combinedBecause: 'They share made-up parts.',
      sessionNotes: ['A made-up note.'],
      colour: 'lavender'
    }),
    canvas('engine', { ideas: [3], colour: 'cyan' })
  ],
  scoredItem: [
    scored('toolkit-whole', {
      canvas: 'toolkit',
      scores: { s: 3, e: 3, r: 3, d: 3 },
      version: 'Both made-up ideas'
    }),
    scored('toolkit-part', {
      canvas: 'toolkit',
      ideas: [2],
      rowNote: 'Score is for #2 alone',
      scores: { s: 3, e: 3, r: 3, d: 3 }
    }),
    scored('engine', {
      canvas: 'engine',
      marker: '3a',
      scores: { s: 3, e: 2, r: 2, d: 3 },
      placedBy: { quadrant: 'fill-in', reason: 'Too made up.' }
    })
  ],
  setAside: [
    madeUpItem('setAside', '5', { reason: 'not-now', note: 'Kept, made up.' }),
    madeUpItem('setAside', '4', { reason: 'in-flight', note: 'Started.' })
  ]
}

const prose = {
  scoringNotes: [
    {
      type: 'list',
      ordered: false,
      items: [[{ type: 'paragraph', content: [{ text: 'A made-up note' }] }]]
    }
  ]
}

describe('/how-we-got-here', () => {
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
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpView({
        page: madeUpItem('page', 'how-we-got-here', { text, prose }),
        items: { 'investment/investment': investment },
        kinds
      })
    })
  })

  async function open() {
    const response = await server.inject({
      url: '/how-we-got-here',
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  test('reads the page by its address, with the investment and its kinds', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/how-we-got-here')
    expect(query.getAll('item')).toContain('investment/investment')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining([
        'priorityOutcome',
        'canvas',
        'scoredItem',
        'setAside',
        'experiment'
      ])
    )
  })

  test('tells six chapters in order, with chapter 07 hidden everywhere', async () => {
    const $ = await open()

    expect($('h1#inv-title').text()).toBe('How it was made up')
    expect(
      $('.inv-chapter')
        .map((_i, el) => el.attribs.id)
        .get()
    ).toEqual([
      'why',
      'criteria',
      'screening',
      'set-aside',
      'scoring',
      'canvases'
    ])
    expect(texts($, '.inv-rail a')).toEqual([
      '01 Short why',
      '02 Short criteria',
      '03 Short screening',
      '04 Short set-aside',
      '05 Short scoring',
      '06 Short canvases'
    ])
    expect($('#recommendations, a[href="#recommendations"]')).toHaveLength(0)
    expect(texts($, '#why .inv-next')).toEqual([
      'Made-up next 02 Made-up criteria ↓'
    ])
    expect($('#canvases .inv-next')).toHaveLength(0)
  })

  test('counts the funnel from the live ideas, the set-aside ones and the scored items', async () => {
    const $ = await open()

    // Five experiments, and idea 3 of the made-up themes area's group
    expect($('.inv-hero-lede').text()).toBe('From 5 made-up ideas to a few.')
    expect($('.inv-funnel').attr('class')).toBe('inv-funnel steps-3')
    expect(texts($, '.inv-funnel a')).toEqual([
      '5 made-up ideas',
      '2 made-up set aside',
      '3 to score, from the other 3'
    ])
  })

  test('marks the chapter rail for its script, with the position copy', async () => {
    const $ = await open()

    const rail = $('nav.inv-rail')
    expect(rail.attr('data-module')).toBe('chapter-rail')
    expect(rail.attr('data-position-text')).toBe(
      '· {{chapterNumber}} of {{chapterCount}}'
    )
  })

  test('draws the split bar with a share per reason and the ideas kept', async () => {
    const $ = await open()

    expect(
      $('.inv-bar > span')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual(['grow-1', 'grow-1', 'is-kept grow-3'])
    expect($('.inv-bar').attr('aria-label')).toBe(
      'Made-up in flight: 1, Made-up not now: 1, Made-up kept: 3, of 5 ideas. 3 kept became 3.'
    )
    expect(texts($, '.inv-bar-step strong')).toEqual(['3 → 3'])
  })

  test('lists set-aside ideas under their reasons, leaving out reasons with none', async () => {
    const $ = await open()

    expect(texts($, '.inv-reason h4')).toEqual([
      'Made-up in flight',
      'Made-up not now'
    ])
    expect($('.inv-reason-items a').attr('href')).toBe('/experiment/made-up-4')
    expect(texts($, '.inv-reason-items li')).toEqual([
      '#4 Made-up 4 Started.',
      '#5 Made-up 5 Kept, made up.'
    ])
  })

  test('names merged ideas, linking the idea each became part of', async () => {
    const $ = await open()

    const merge = $('.inv-more').first().find('li')
    expect(merge.text()).toBe(
      '#11 A made-up merged idea is part of #1 Made-up 1. It was made up twice.'
    )
    expect(merge.find('b').text()).toBe('#11 A made-up merged idea')
    expect(merge.find('a').attr('href')).toBe('/experiment/made-up-1')
  })

  test('leaves out the merged ideas when the pack names none', async () => {
    const view = madeUpView({
      page: madeUpItem('page', 'how-we-got-here', { text, prose }),
      items: { 'investment/investment': investment },
      kinds
    })
    const { merged, ...pack } = view.items['pack/pack'].data
    view.items['pack/pack'] = { ...view.items['pack/pack'], data: pack }
    backend.get.mockResolvedValue({ statusCode: 200, payload: view })

    const $ = await open()

    expect(merged).toHaveLength(1)
    expect($('summary:contains("Made-up merges")')).toHaveLength(0)
  })

  test('places counters on the matrix by score, fanning out shared points, and moved ones where the group put them', async () => {
    const $ = await open()

    const counters = $('.impact-matrix-plot .impact-counter')
    expect(counters.map((_i, el) => $(el).attr('class')).get()).toEqual([
      'impact-counter matrix-deliverability-3 matrix-impact-9 matrix-offset-minus-0-5 colour-lavender',
      'impact-counter matrix-deliverability-3 matrix-impact-9 matrix-offset-0-5 colour-lavender',
      'impact-counter matrix-deliverability-3 matrix-impact-4-5 matrix-offset-0 colour-cyan is-moved'
    ])
    expect(texts($, '.impact-matrix-plot .impact-counter')).toEqual([
      '1+2',
      '2',
      '3a'
    ])
    expect($('.impact-matrix-plot').attr('aria-label')).toBe(
      'A made-up chart. #1+2 Made-up toolkit-whole: 9, 3, Made-up wins. #2 Made-up toolkit-part: 9, 3, Made-up wins. #3a Made-up engine: 7, 3, Made-up fill-ins.'
    )
  })

  test('keys the legend to the canvases, with scores and quadrants', async () => {
    const $ = await open()

    const first = $('.impact-legend li').first()
    expect(first.find('a').attr('href')).toBe('#canvas-toolkit')
    expect(first.find('.impact-legend-scores').attr('aria-label')).toBe(
      'S 3, E 3, R 3, D 3'
    )
    expect(texts($, '.impact-legend-quadrant')).toEqual([
      'Made-up wins',
      'Made-up wins',
      'Made-up fill-ins'
    ])
    expect(
      $('.impact-legend-head abbr')
        .map((_i, el) => $(el).attr('title'))
        .get()
    ).toEqual(['Made-up S', 'Made-up E', 'Made-up R', 'Made-up D'])
  })

  test('opens a ledger row per canvas, coloured, with where its scores landed', async () => {
    const $ = await open()

    const toolkit = $('details#canvas-toolkit')
    expect(toolkit.attr('class')).toBe('inv-ledger-row tone-lavender')
    expect(texts($, '#canvas-toolkit .inv-ledger-score small')).toEqual([
      'Both made-up ideas',
      'Score is for #2 alone'
    ])
    expect(toolkit.find('.inv-ledger-links a')).toHaveLength(2)
    expect(toolkit.find('.inv-ledger-notes li').text()).toBe('A made-up note.')

    const engine = $('details#canvas-engine')
    expect(engine.attr('class')).toBe('inv-ledger-row tone-cyan')
    expect(engine.find('.inv-ledger-score small')).toHaveLength(0)
    expect(engine.find('.inv-ledger-links, .inv-ledger-notes')).toHaveLength(0)
  })

  test('names an idea on a canvas with no page, such as a hidden card, by its number, without a link', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpView({
        page: madeUpItem('page', 'how-we-got-here', { text, prose }),
        items: { 'investment/investment': investment },
        kinds: {
          ...kinds,
          experiment: kinds.experiment.filter(({ data }) => data.id !== 2)
        }
      })
    })
    const $ = await open()

    const links = $('#canvas-toolkit .inv-ledger-links')
    expect(links.find('a')).toHaveLength(1)
    expect(links.find('span[title]')).toHaveLength(0)
    expect(links.text()).toContain('#2')
  })

  test('puts the screening checks’ conditions in lower case', async () => {
    const $ = await open()

    expect(texts($, '.inv-if-no')).toEqual(['If not Set aside.'])
  })
})
