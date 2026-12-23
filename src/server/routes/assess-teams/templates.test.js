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
  pageTitle: 'Made-up teams',
  pageDescription: 'A made-up description',
  heroTitle: 'Which made-up team?',
  heroIntro: 'Made-up teams try made-up ideas.',
  profilesHeading: 'Pick a made-up team.',
  profilesIntro: 'Made-up size does not matter.',
  profileBestWhenLabel: 'Made-up best when',
  profileWatchForLabel: 'Made-up watch for',
  boardEyebrow: 'Made-up placing',
  boardHeading: 'Made-up homes',
  boardShownStatus: '{{shownCount}} of {{totalCount}} made up',
  searchLabel: 'Find a made-up idea',
  searchPlaceholder: 'Search made-up words',
  teamFiltersAriaLabel: 'Filter by made-up team',
  teamFilterAllText: 'Every one',
  ticketExperimentLabel: 'Idea {{experimentNumber}}',
  ticketFirstTestLabel: 'Made-up first test',
  ticketFirstTestDetail: '{{shape}} for {{duration}}',
  ticketAlsoFitsLabel: 'Also made up for',
  ticketLinkText: 'Open the made-up idea',
  ticketLinkHidden: ': {{experimentTitle}} (opens in a new tab)',
  emptyMessage: 'No made-up ideas match.',
  conversationEyebrow: 'A made-up conversation',
  conversationHeading: 'Made-up placing is a guess.',
  conversationNumbers: ['01', '02'],
  conversationQuestions: ['Made-up permission?', 'Made-up evidence?'],
  conversationDetails: ['Who allows it?', 'Who has it?']
}

const fit = (key, lead, data = {}) =>
  madeUpItem('deliveryTeamFit', key, {
    lead,
    rationale: `A made-up reason for ${key}.`,
    alsoFits: [],
    ...data
  })

const kinds = {
  deliveryTeam: madeUpAssessment.teams,
  horizon: madeUpAssessment.horizons,
  originalExperiment: [
    madeUpOriginal(1, { horizon: 'Later' }),
    madeUpOriginal(2, { proposition: 'About made-up hedgerows.' }),
    madeUpOriginal(3, { horizon: 'Next' })
  ],
  assessment: [
    madeUpItem('assessment', '2', {
      shape: 'A made-up probe',
      duration: '3 weeks'
    })
  ],
  deliveryTeamFit: [
    fit('1', 'wayfinders'),
    fit('2', 'wayfinders', { alsoFits: ['delivery-team', 'radical-team'] }),
    fit('3', 'radical-team')
  ]
}

describe('/assess/teams', () => {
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
      payload: madeUpAssessView('assess-teams', text, kinds)
    })
  })

  async function open(url = '/assess/teams') {
    const response = await server.inject({ url, auth: signedIn() })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()
  const lanes = ($) =>
    $('.team-fit-lane')
      .map((_i, el) => [
        [
          $(el).find('h3').text(),
          $(el)
            .find('h4')
            .map((_j, h) => $(h).text())
            .get()
        ]
      ])
      .get()

  test('reads the page by its address, with the fits, teams, ideas, assessments and horizons', async () => {
    await open()

    const query = new URL(backend.get.mock.calls[0][0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/assess/teams')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining([
        'deliveryTeamFit',
        'deliveryTeam',
        'originalExperiment',
        'assessment',
        'horizon'
      ])
    )
  })

  test('marks its own link in the assess pages’ header', async () => {
    const $ = await open()

    expect(
      $('.team-assess-page > header.site-header [aria-current="page"]').attr(
        'href'
      )
    ).toBe('/assess/teams')
    expect($('main').attr('data-module')).toBe('filters')
  })

  test('describes each team, numbered, in the content’s order', async () => {
    const $ = await open()

    expect(
      $('.team-profile-card')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual([
      'team-profile-card team-wayfinders',
      'team-profile-card team-delivery-team',
      'team-profile-card team-radical-team'
    ])
    expect(texts($, '.team-profile-number')).toEqual(['01', '02', '03'])
    expect(texts($, '.team-profile-card.team-wayfinders dt')).toEqual([
      'Made-up best when',
      'Made-up watch for'
    ])
    expect(texts($, '.team-profile-card.team-wayfinders dd')).toEqual([
      'The idea is made up.',
      'Anything real.'
    ])
  })

  test('puts each idea in its lead team’s lane, in horizon order, leaving out empty lanes', async () => {
    const $ = await open()

    expect(lanes($)).toEqual([
      ['Made-up wayfinders', ['Made-up idea 2', 'Made-up idea 1']],
      ['Made-up radical-team', ['Made-up idea 3']]
    ])
    expect($('.team-fit-columns').attr('class')).toBe('team-fit-columns')
    expect(texts($, '.team-fit-lane header > span')).toEqual(['02', '01'])
    expect($('.team-fit-lane.team-radical-team').attr('aria-labelledby')).toBe(
      'lane-radical-team'
    )
    expect($('[role="status"]').text()).toBe('3 of 3 made up')
    expect($('.team-fit-empty').attr('hidden')).toBe('hidden')
  })

  test('shows a ticket’s number, horizon, reason, first test, other teams and links', async () => {
    const $ = await open()
    const ticket = $('.team-fit-ticket').first()

    expect(
      texts(
        $,
        '.team-fit-lane:first-child .team-fit-ticket:first-child .team-fit-ticket-topline span'
      )
    ).toEqual(['Idea 02', 'Now'])
    expect(ticket.find('h4 a').attr('href')).toBe('/experiment/02-made-up-idea')
    expect(ticket.find('h4 + p').text()).toBe('A made-up reason for 2.')
    expect(ticket.find('.team-fit-test').text()).toBe(
      'Made-up first testA made-up probe for 3 weeks'
    )
    expect(ticket.find('.team-fit-secondary').text()).toBe(
      'Also made up forMade-up delivery-team · Made-up radical-team'
    )
    const link = ticket.find('.team-fit-link')
    expect(link.attr('target')).toBe('_blank')
    expect(link.attr('rel')).toBe('noopener noreferrer')
    expect(link.find('.visually-hidden').text()).toBe(
      ': Made-up idea 2 (opens in a new tab)'
    )

    // Without an assessment or other teams, the ticket leaves those lines out
    expect(
      $('.team-fit-ticket').eq(1).find('.team-fit-test, .team-fit-secondary')
    ).toHaveLength(0)
  })

  test('has a team button for each team, counting every fit, with All chosen', async () => {
    const $ = await open()

    expect(texts($, 'form.team-fit-filters button')).toEqual([
      'Every one 3',
      'Made-up wayfinders 2',
      'Made-up delivery-team 0',
      'Made-up radical-team 1'
    ])
    expect($('button[data-filters-key="all"]').attr('aria-pressed')).toBe(
      'true'
    )
    expect($('button[data-filters-key="all"]').attr('name')).toBeUndefined()
    expect($('button[data-filters-key="wayfinders"]').attr('name')).toBe('team')
  })

  test('shows one team’s lane, single, with its button chosen', async () => {
    const $ = await open('/assess/teams?team=radical-team')

    expect(lanes($)).toEqual([['Made-up radical-team', ['Made-up idea 3']]])
    expect($('.team-fit-columns').attr('class')).toBe(
      'team-fit-columns is-single'
    )
    expect($('button[value="radical-team"]').attr('aria-pressed')).toBe('true')
    expect($('button[value="radical-team"]').attr('class')).toBe('is-active')
    expect($('[role="status"]').text()).toBe('1 of 3 made up')
  })

  test('the team filter and the search are GET forms, each keeping the other', async () => {
    const $ = await open('/assess/teams?team=wayfinders&q=hedgerows')

    const teams = $('form.team-fit-filters')
    expect(teams.attr('method')).toBe('get')
    expect(teams.attr('action')).toBe('/assess/teams')
    expect(teams.attr('role')).toBe('group')
    expect(teams.attr('aria-label')).toBe('Filter by made-up team')
    expect(teams.find('input[name="q"]').attr('value')).toBe('hedgerows')

    const search = $('input[type="search"]')
    expect(search.attr('value')).toBe('hedgerows')
    const searchForm = $(`form#${search.attr('form')}`)
    expect(searchForm.attr('hidden')).toBe('hidden')
    expect(searchForm.find('input[name="team"]').attr('value')).toBe(
      'wayfinders'
    )
  })

  test('searches the title and proposition, and says when nothing matches', async () => {
    let $ = await open('/assess/teams?q=HEDGEROWS')
    expect(lanes($)).toEqual([['Made-up wayfinders', ['Made-up idea 2']]])

    $ = await open('/assess/teams?team=radical-team&q=hedgerows')
    expect(lanes($)).toEqual([])
    expect($('[role="status"]').text()).toBe('0 of 3 made up')
    expect($('.team-fit-empty').attr('hidden')).toBeUndefined()
    expect($('.team-fit-empty').text()).toBe('No made-up ideas match.')
  })

  test('marks the parts the filters module swaps, and shows the conversation', async () => {
    const $ = await open()

    expect(
      $('[data-filters-region]')
        .map((_i, el) => $(el).attr('data-filters-region'))
        .get()
    ).toEqual(['search', 'teams', 'lanes', 'empty'])
    expect(texts($, '.team-fit-conversation li strong')).toEqual([
      'Made-up permission?',
      'Made-up evidence?'
    ])
    expect(texts($, '.team-fit-conversation li span')).toEqual(['01', '02'])
  })

  test('refuses a fit that names a missing team', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpAssessView('assess-teams', text, {
        ...kinds,
        deliveryTeamFit: [fit('1', 'wayfinders', { alsoFits: ['made-up'] })]
      })
    })
    const response = await server.inject({
      url: '/assess/teams',
      auth: signedIn()
    })

    expect(response.statusCode).toBe(500)
  })

  test('refuses conversation lists of different lengths', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpAssessView(
        'assess-teams',
        { ...text, conversationDetails: ['One'] },
        kinds
      )
    })
    const response = await server.inject({
      url: '/assess/teams',
      auth: signedIn()
    })

    expect(response.statusCode).toBe(500)
  })
})
