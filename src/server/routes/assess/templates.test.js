import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpAssessment,
  madeUpAssessView,
  madeUpItem,
  madeUpOriginal
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// Made-up copy for the names the template asks for
const text = {
  pageTitle: 'Made-up assessment',
  pageDescription: 'A made-up description',
  heroTitle: 'Where should the made-up learning go?',
  illustrationBadge: 'Made up for illustration',
  methodHeading: 'Read the made-up signals.',
  methodNumbers: ['01', '02', '03'],
  methodTitles: ['Worth', 'Known', 'Cheap'],
  methodQuestions: ['Is it worth it?', 'Is it known?', 'Is it cheap?'],
  methodDetails: ['Made-up prize', 'Made-up confidence', 'Made-up cost'],
  contextEyebrow: 'Made-up labels',
  contextHeading: 'Each made-up label suggests a step.',
  contextIntro: 'Made-up labels do not rank.',
  contextCallLabels: ['Made-up do', 'Made-up learn'],
  contextCallHeadings: ['Test it', 'Check it'],
  contextCallDetails: ['When it is made up.', 'When it is unclear.'],
  boardHeading: 'All made-up candidates',
  boardViewLinkTexts: ['By team', 'By mission', 'By theme', 'By person'],
  boardShownStatus: '{{shownCount}} made-up shown',
  searchLabel: 'Find a made-up idea',
  searchPlaceholder: 'Search made-up titles',
  callFiltersAriaLabel: 'Filter by made-up call',
  callFilterAllText: 'Every one',
  miniSignalValueLetter: 'W',
  miniSignalEvidenceLetter: 'K',
  miniSignalLearnabilityLetter: 'C',
  miniSignalValueHidden: 'Worth {{valueLevel}}, ',
  miniSignalEvidenceHidden: 'known {{evidenceLevel}}, ',
  miniSignalLearnabilityHidden: 'cheap {{learnabilityLevel}}',
  callCopyDoFirst: 'Made-up advice to do it first.',
  callCopyLearnFirst: 'Made-up advice to learn first.',
  callCopyLater: 'Made-up advice to wait.',
  readExperimentLinkText: 'Read the made-up idea',
  signalValueLabel: 'Worth',
  signalEvidenceLabel: 'Known',
  signalLearnabilityLabel: 'Cheap',
  signalLevelHigh: 'TALL',
  signalLevelMedium: 'MIDDLING',
  signalLevelLow: 'SHORT',
  signalValueNote: 'Prize {{prize}} · leverage {{leverage}}',
  signalEvidenceNote: 'Problem {{problem}} · mechanism {{mechanism}}',
  signalLearnabilityNote: '{{learnability}} of 5',
  testShapeLabel: 'Made-up test',
  durationLabel: 'Made-up length',
  coreTeamLabel: 'Made-up team',
  coreTeamValue: '{{fte}} made-up people',
  emptyMessage: 'No made-up candidates match.',
  gatesEyebrow: 'After a made-up experiment',
  gatesHeading: 'Made-up evidence decides.',
  gateNames: ['Stop', 'Go'],
  gateMeanings: ['Stop the made-up work.', 'Go on with it.'],
  gatesFootnote: 'Agree made-up thresholds first.'
}

const assessment = (key, call, scores = {}) =>
  madeUpItem('assessment', key, {
    prize: 5,
    leverage: 3,
    problem: 2,
    mechanism: 2,
    learnability: 3,
    call,
    shape: `A made-up probe for ${key}`,
    duration: '2 weeks',
    fte: 1.5,
    ...scores
  })

const kinds = {
  portfolioCall: madeUpAssessment.calls,
  originalExperiment: [
    madeUpOriginal(1, { title: 'Made-up fields', horizon: 'Now -> Next' }),
    madeUpOriginal(2, { title: 'Made-up rivers' }),
    madeUpOriginal(10, { title: 'Made-up fields again' })
  ],
  assessment: [
    assessment('1', 'do-first'),
    assessment('2', 'learn-first', {
      prize: 1,
      leverage: 2,
      problem: 5,
      mechanism: 4
    }),
    assessment('10', 'do-first')
  ]
}

describe('/assess', () => {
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
    backend.get.mockReset()
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpAssessView('assess', text, kinds)
    })
  })

  async function open(url = '/assess') {
    const response = await server.inject({ url, auth: signedIn() })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()
  const shown = ($) => texts($, '.assessment-title strong')

  test('reads the page by its address, with its header, the candidates and the calls', async () => {
    await open()

    const query = new URL(backend.get.mock.calls[0][0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/assess')
    expect(query.getAll('item')).toContain('page/assess-navigation')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining([
        'assessment',
        'originalExperiment',
        'portfolioCall'
      ])
    )
  })

  test('has the assess pages’ header, with no link marked as this page', async () => {
    const $ = await open()

    expect($('title').text()).toBe('Made-up assessment')
    expect(
      $('.assess-page > header.site-header .wordmark').attr('aria-label')
    ).toBe('Made-up pack home')
    expect(texts($, '.site-header nav a')).toEqual([
      'Ideas',
      'Teams',
      'Missions',
      'Themes',
      'People',
      'Challenges',
      'Export'
    ])
    expect($('.site-header nav a').first().attr('href')).toBe('/#experiments')
    expect($('.site-header [aria-current]')).toHaveLength(0)
    expect($('main#main-content').attr('data-module')).toBe('filters')
  })

  test('shows the method, the labels with their calls’ colours, and the gates', async () => {
    const $ = await open()

    expect(texts($, '.assessment-method-grid h3')).toEqual([
      'Worth',
      'Known',
      'Cheap'
    ])
    expect(
      $('.assessment-method-grid article')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual(['colour-yellow', 'colour-cyan', 'colour-pink'])
    expect(
      $('.portfolio-context-list .portfolio-call')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual([
      'portfolio-call call-do-first',
      'portfolio-call call-learn-first'
    ])
    expect(texts($, '.assessment-gates li span')).toEqual(['01', '02'])
    expect(texts($, '.assessment-board-actions a')).toEqual([
      'By team ↗',
      'By mission ↗',
      'By theme ↗',
      'By person ↗'
    ])
  })

  test('lists every candidate, in the content’s order, with its signals and first test', async () => {
    const $ = await open()

    expect(shown($)).toEqual([
      'Made-up fields',
      'Made-up rivers',
      'Made-up fields again'
    ])
    expect($('[role="status"]').text()).toBe('3 made-up shown')

    const first = $('details.assessment-row').first()
    expect(first.find('.assessment-number').text()).toBe('01')
    expect(first.find('.assessment-title small').text()).toBe('Now -> Next')
    expect(first.find('summary .portfolio-call').attr('class')).toBe(
      'portfolio-call call-do-first'
    )
    expect(first.find('summary .portfolio-call').text()).toBe(
      'MADE-UP DO-FIRST'
    )
    // Worth (5 + 3) / 2 = 4 is high, known 2 is low, cheap 3 is medium; said, not only coloured
    expect(
      first
        .find('.assessment-mini-signals i')
        .map((_i, el) => $(el).attr('data-level'))
        .get()
    ).toEqual(['HIGH', 'LOW', 'MEDIUM'])
    expect(first.find('.assessment-mini-signals .visually-hidden').text()).toBe(
      'Worth tall, known short, cheap middling'
    )
    expect(
      texts($, 'details.assessment-row:first-child .assessment-signal strong')
    ).toEqual(['TALL', 'SHORT', 'MIDDLING'])
    expect(first.find('.assessment-signal').first().attr('class')).toBe(
      'assessment-signal level-high'
    )
    expect(first.find('.assessment-signal small').first().text()).toBe(
      'Prize 5 · leverage 3'
    )
    expect(first.find('.assessment-call-copy').text()).toBe(
      'Made-up advice to do it first.'
    )
    expect(first.find('.assessment-row-copy a').attr('href')).toBe(
      '/experiment/01-made-up-idea'
    )
    expect(texts($, 'details.assessment-row:first-child dd')).toEqual([
      'A made-up probe for 1',
      '2 weeks',
      '1.5 made-up people'
    ])
    expect($('.assessment-empty').attr('hidden')).toBe('hidden')
  })

  test('has a call button for each call, counting every assessment, with All chosen', async () => {
    const $ = await open()
    const buttons = $('form.assessment-call-filters button')

    expect(texts($, 'form.assessment-call-filters button')).toEqual([
      'Every one 3',
      'MADE-UP DO-FIRST 2',
      'MADE-UP LEARN-FIRST 1',
      'MADE-UP LATER 0'
    ])
    expect(buttons.map((_i, el) => $(el).attr('aria-pressed')).get()).toEqual([
      'true',
      'false',
      'false',
      'false'
    ])
    expect(buttons.first().attr('name')).toBeUndefined()
    expect(buttons.eq(1).attr('name')).toBe('call')
    expect(buttons.eq(1).attr('value')).toBe('do-first')
  })

  test('the call filter and the search work as GET forms, each keeping the other', async () => {
    const $ = await open('/assess?call=do-first&q=fields')

    const calls = $('form.assessment-call-filters')
    expect(calls.attr('method')).toBe('get')
    expect(calls.attr('action')).toBe('/assess')
    expect(calls.attr('role')).toBe('group')
    expect(calls.attr('aria-label')).toBe('Filter by made-up call')
    expect(calls.find('input[type="hidden"][name="q"]').attr('value')).toBe(
      'fields'
    )

    const search = $('input[type="search"]')
    expect(search.attr('name')).toBe('q')
    expect(search.attr('value')).toBe('fields')
    const searchForm = $(`form#${search.attr('form')}`)
    expect(searchForm.attr('method')).toBe('get')
    expect(searchForm.attr('hidden')).toBe('hidden')
    expect(searchForm.find('input[name="call"]').attr('value')).toBe('do-first')
    expect(
      searchForm.find('input[name="call"]').attr('disabled')
    ).toBeUndefined()
  })

  test('without a filter, the forms carry nothing extra', async () => {
    const $ = await open()

    expect(
      $('form.assessment-call-filters input[name="q"]').attr('disabled')
    ).toBe('disabled')
    expect(
      $('form#assessment-search input[name="call"]').attr('disabled')
    ).toBe('disabled')
  })

  test('shows one call, with its button chosen, and counts still for every assessment', async () => {
    const $ = await open('/assess?call=do-first')

    expect(shown($)).toEqual(['Made-up fields', 'Made-up fields again'])
    expect($('[role="status"]').text()).toBe('2 made-up shown')
    expect($('button[value="do-first"]').attr('aria-pressed')).toBe('true')
    expect($('button[value="do-first"]').attr('class')).toBe('is-active')
    expect($('button[data-filters-key="all"]').attr('aria-pressed')).toBe(
      'false'
    )
    expect(texts($, 'form.assessment-call-filters button')[0]).toBe(
      'Every one 3'
    )
  })

  test('searches the titles, and shows the empty message when nothing matches', async () => {
    let $ = await open('/assess?q=again')
    expect(shown($)).toEqual(['Made-up fields again'])

    $ = await open('/assess?q=nothing&call=learn-first')
    expect(shown($)).toEqual([])
    expect($('[role="status"]').text()).toBe('0 made-up shown')
    expect($('.assessment-empty').attr('hidden')).toBeUndefined()
    expect($('.assessment-empty').text()).toBe('No made-up candidates match.')
  })

  test('marks the parts the filters module swaps', async () => {
    const $ = await open()

    expect(
      $('[data-filters-region]')
        .map((_i, el) => $(el).attr('data-filters-region'))
        .get()
    ).toEqual(['search', 'calls', 'results', 'empty'])
    expect($('[data-filters-status]').attr('role')).toBe('status')
    expect(
      $('[data-filters-key]')
        .map((_i, el) => $(el).attr('data-filters-key'))
        .get()
    ).toEqual(['all', 'do-first', 'learn-first', 'later'])
  })

  test('ignores an unknown call', async () => {
    const $ = await open('/assess?call=made-up')

    expect(shown($)).toHaveLength(3)
    expect($('button[data-filters-key="all"]').attr('aria-pressed')).toBe(
      'true'
    )
  })
})
