import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpItem,
  madeUpProse,
  madeUpView
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

const text = {
  metaTitle: 'About the made-up team',
  metaDescription: 'A made-up description',
  headerWordmark: 'Made-up pack',
  headerHomeLabel: 'Made-up pack home',
  navLabel: 'Made-up navigation',
  navLinkTexts: ['Ideas', 'Assess', 'Challenges', 'Export'],
  heroTitle: 'A made-up team helps.',
  offerEyebrow: 'Made-up offer',
  offerHeading: 'Where a made-up team could help',
  offerMissions: ['Mission 1', 'Missions 2 and 3'],
  offerTitles: ['Map it', 'Measure it'],
  offerBodies: ['Map the made-up things.', 'Measure the made-up things.'],
  closingEyebrow: 'Made-up short',
  closingText: 'A made-up close.'
}

describe('/about', () => {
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
        page: madeUpItem('page', 'about', {
          text,
          prose: { heroIntro: madeUpProse('A made-up intro.', 'And more.') }
        })
      })
    })
  })

  async function open() {
    const response = await server.inject({ url: '/about', auth: signedIn() })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  test('reads the page by its address', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/about')
  })

  test('has the static header, with its four links', async () => {
    const $ = await open()

    expect($('title').text()).toBe('About the made-up team')
    expect($('header.site-header .wordmark').attr('aria-label')).toBe(
      'Made-up pack home'
    )
    expect(
      $('header.site-header nav a')
        .map((_i, el) => $(el).attr('href'))
        .get()
    ).toEqual(['/#experiments', '/assess', '/challenges', '/publication'])
    expect($('header.site-header [aria-current]')).toHaveLength(0)
  })

  test('shows the intro, each offer with its mission, and the close', async () => {
    const $ = await open()

    expect($('.wayfinder-hero h1').text()).toBe('A made-up team helps.')
    expect($('.wayfinder-intro-panel p')).toHaveLength(2)
    expect(
      $('.wayfinder-offer-grid article')
        .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
        .get()
    ).toEqual([
      'Mission 1 Map it Map the made-up things.',
      'Missions 2 and 3 Measure it Measure the made-up things.'
    ])
    expect($('.wayfinder-close p').last().text()).toBe('A made-up close.')
  })
})
