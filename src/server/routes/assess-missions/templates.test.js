import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpAssessment,
  madeUpAssessView,
  madeUpOriginal
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// Made-up copy for the names the template asks for
const text = {
  pageTitle: 'Made-up missions',
  pageDescription: 'A made-up description',
  heroTitle: 'Which made-up mission?',
  heroIntro: 'Made-up ideas sit under made-up missions.',
  indexHeading: 'Three made-up missions.',
  indexMissionLabel: 'Mission {{missionNumber}}',
  indexCountHidden: ' made-up ideas',
  boardEyebrow: 'Made-up grouping',
  boardHeading: 'Made-up ideas by mission',
  boardShownStatus: '{{shownCount}} of {{totalCount}} made up',
  searchLabel: 'Find a made-up idea',
  searchPlaceholder: 'Search made-up words',
  showAllButton: 'Show every made-up mission',
  groupNumberLabel: 'Mission',
  groupPrimaryCount: '{{primaryCount}} first',
  cardExperimentLabel: 'Idea {{experimentNumber}}',
  cardAlsoSupportsLabel: 'Also helps',
  cardAlsoSupportsMission: 'Mission {{missionNumber}} · {{missionName}}',
  cardValueChainLabel: 'If made-up right',
  cardLinkText: 'Open the made-up idea',
  cardLinkHidden: ': {{experimentTitle}} (opens in a new tab)',
  groupEmptyMessage: 'No made-up idea is first here.',
  emptyMessage: 'No made-up ideas match.',
  footnote: 'A made-up footnote.'
}

const kinds = {
  transformationMission: madeUpAssessment.missions,
  horizon: madeUpAssessment.horizons,
  originalExperiment: [
    madeUpOriginal(1, { horizon: 'Later' }),
    madeUpOriginal(2, {
      horizon: 'Now -> Next',
      strategy: {
        primaryMission: 'M2',
        secondaryMission: 'M1',
        rationale: 'Because of made-up hedgerows'
      }
    }),
    madeUpOriginal(3),
    // No value chain: counted against its mission, but not shown
    madeUpOriginal(4, { value: undefined })
  ]
}

describe('/assess/missions', () => {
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
      payload: madeUpAssessView('assess-missions', text, kinds)
    })
  })

  async function open(url = '/assess/missions') {
    const response = await server.inject({ url, auth: signedIn() })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()
  const groups = ($) =>
    $('.mission-group')
      .map((_i, el) => [
        [
          $(el).find('h3').text(),
          $(el)
            .find('.mission-card h4')
            .map((_j, h) => $(h).text())
            .get()
        ]
      ])
      .get()

  test('reads the page by its address, with the ideas, missions and horizons', async () => {
    await open()

    const query = new URL(backend.get.mock.calls[0][0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/assess/missions')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining([
        'originalExperiment',
        'transformationMission',
        'horizon'
      ])
    )
  })

  test('marks its own link in the assess pages’ header', async () => {
    const $ = await open()

    expect(
      $('.mission-page > header.site-header [aria-current="page"]').attr('href')
    ).toBe('/assess/missions')
    expect($('main').attr('data-module')).toBe('filters')
  })

  test('has a button for each mission, numbered, counting the ideas first placed against it', async () => {
    const $ = await open()

    expect(texts($, '.mission-index-grid button')).toEqual([
      'Mission 01 Made-up mission 1 03 made-up ideas',
      'Mission 02 Made-up mission 2 01 made-up ideas',
      'Mission 03 Made-up mission 3 00 made-up ideas'
    ])
    expect(
      $('.mission-index-grid button')
        .map((_i, el) => $(el).attr('aria-pressed'))
        .get()
    ).toEqual(['false', 'false', 'false'])
    expect($('.mission-index-grid button').first().attr('value')).toBe('m1')
  })

  test('groups the ideas by mission in horizon order, each empty group saying so', async () => {
    const $ = await open()

    expect(groups($)).toEqual([
      ['Made-up mission 1', ['Made-up idea 3', 'Made-up idea 1']],
      ['Made-up mission 2', ['Made-up idea 2']],
      ['Made-up mission 3', []]
    ])
    expect(
      $('.mission-group')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual([
      'mission-group mission-m1',
      'mission-group mission-m2',
      'mission-group mission-m3'
    ])
    expect($('.mission-m1').attr('aria-labelledby')).toBe('mission-m1')
    expect(texts($, '.mission-group-number')).toEqual([
      'Mission01',
      'Mission02',
      'Mission03'
    ])
    expect(texts($, '.mission-group header strong')).toEqual([
      '03 first',
      '01 first',
      '00 first'
    ])
    expect($('.mission-m3 .mission-group-empty').text()).toBe(
      'No made-up idea is first here.'
    )
    expect($('[role="status"]').text()).toBe('3 of 4 made up')
    expect($('.mission-empty').attr('hidden')).toBe('hidden')
  })

  test('shows each idea’s number, horizon, second mission, value chain and links', async () => {
    const $ = await open()
    const card = $('.mission-m2 .mission-card')

    expect(texts($, '.mission-m2 .mission-card-topline span')).toEqual([
      'Idea 02',
      'Now -> Next'
    ])
    expect(card.find('h4 a').attr('href')).toBe('/experiment/02-made-up-idea')
    expect(
      card.find('.mission-card-secondary').text().replace(/\s+/g, ' ').trim()
    ).toBe('Also helps Mission 1 · Made-up mission 1')
    expect(texts($, '.mission-m2 .mission-value-chain li')).toEqual([
      'A made-up step',
      'A made-up result'
    ])
    const link = card.find('.mission-card-link')
    expect(link.attr('target')).toBe('_blank')
    expect(link.attr('rel')).toBe('noopener noreferrer')
    expect(link.find('.visually-hidden').text()).toBe(
      ': Made-up idea 2 (opens in a new tab)'
    )
    expect($('.mission-m1 .mission-card-secondary')).toHaveLength(0)
  })

  test('shows one mission, without the other groups; its button then shows them all again', async () => {
    const $ = await open('/assess/missions?mission=m2')

    expect(groups($)).toEqual([['Made-up mission 2', ['Made-up idea 2']]])
    const chosen = $('.mission-index-grid button[data-filters-key="m2"]')
    expect(chosen.attr('aria-pressed')).toBe('true')
    expect(chosen.attr('class')).toBe('is-active')
    expect(chosen.attr('name')).toBeUndefined()
    expect($('[data-filters-key="show-all"]').attr('class')).toBeUndefined()
    expect($('[role="status"]').text()).toBe('1 of 4 made up')
  })

  test('“Show all” and the search are GET forms, each keeping the other', async () => {
    const $ = await open('/assess/missions?mission=m1&q=made-up')

    const showAll = $('[data-filters-key="show-all"]')
    expect(showAll.attr('type')).toBe('submit')
    expect(showAll.attr('name')).toBeUndefined()
    const missions = $(`form#${showAll.attr('form')}`)
    expect(missions.attr('class')).toBe('mission-index-grid')
    expect(missions.attr('method')).toBe('get')
    expect(missions.attr('action')).toBe('/assess/missions')
    expect(missions.find('input[type="hidden"][name="q"]').attr('value')).toBe(
      'made-up'
    )

    const search = $('input[type="search"]')
    expect(search.attr('value')).toBe('made-up')
    const searchForm = $(`form#${search.attr('form')}`)
    expect(searchForm.attr('hidden')).toBe('hidden')
    expect(searchForm.find('input[name="mission"]').attr('value')).toBe('m1')
  })

  test('searches the title, proposition and rationale, and says when nothing matches', async () => {
    let $ = await open('/assess/missions?q=%20HEDGEROWS%20')
    expect(groups($)).toEqual([
      ['Made-up mission 1', []],
      ['Made-up mission 2', ['Made-up idea 2']],
      ['Made-up mission 3', []]
    ])

    $ = await open('/assess/missions?mission=m1&q=hedgerows')
    expect(groups($)).toEqual([])
    expect($('[role="status"]').text()).toBe('0 of 4 made up')
    expect($('.mission-empty').attr('hidden')).toBeUndefined()
  })

  test('marks the parts the filters module swaps', async () => {
    const $ = await open()

    expect(
      $('[data-filters-region]')
        .map((_i, el) => $(el).attr('data-filters-region'))
        .get()
    ).toEqual(['missions', 'search', 'show-all', 'groups', 'empty'])
    expect($('[data-filters-status]').attr('role')).toBe('status')
  })

  test('refuses an idea whose second mission is missing', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpAssessView('assess-missions', text, {
        ...kinds,
        originalExperiment: [
          madeUpOriginal(1, {
            strategy: {
              primaryMission: 'M1',
              secondaryMission: 'M9',
              rationale: 'Made up'
            }
          })
        ]
      })
    })
    const response = await server.inject({
      url: '/assess/missions',
      auth: signedIn()
    })

    expect(response.statusCode).toBe(500)
  })
})
