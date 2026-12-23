import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpExperiment as experiment,
  madeUpHomeView as homeContent
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

describe('#homeController', () => {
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
      payload: homeContent()
    })
  })

  async function home() {
    const response = await server.inject({ url: '/', auth: signedIn() })
    return { response, $: load(response.result) }
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  test('reads the page, its parts and the shared parts in one call, as the person', async () => {
    const { response } = await home()

    expect(response.statusCode).toBe(statusCodes.ok)
    expect(backend.get).toHaveBeenCalledTimes(1)
    const [url, options] = backend.get.mock.calls[0]
    const query = new URL(url, 'http://backend').searchParams
    expect(query.get('path')).toBe('/')
    expect(query.getAll('item')).toEqual([
      'page/layout',
      'pack/pack',
      'investment/investment'
    ])
    expect(query.getAll('kind')).toEqual([
      'area',
      'experiment',
      'inspirationPerson',
      'scoredItem',
      'canvas'
    ])
    expect(options).toEqual({ userToken: 'made-up-access-token' })
  })

  test('shows the hero, last updated on the content date', async () => {
    const { $ } = await home()

    expect($('title').text()).toBe('Made-up hub')
    expect($('.curated-pack > .curated-header')).toHaveLength(1)
    expect($('.curated-hero .eyebrow').text()).toBe(
      'Made up on 22 December 2026'
    )
    expect($('h1').text()).toBe('A made-up pack')
    expect($('.curated-hero-intro p').text()).toBe(
      'A made-up standfirst for the pack.'
    )
    expect($('.curated-hero-jump').attr('href')).toBe('#area-index')
  })

  test('shows the briefing, with where to start', async () => {
    const { $ } = await home()

    expect(texts($, '.curated-briefing-grid article h3')).toEqual([
      'A made-up section',
      'Where to start'
    ])
    expect(texts($, '.curated-block-number')).toEqual(['01', '02'])
    expect($('.curated-briefing-grid article.is-start h3').text()).toBe(
      'Where to start'
    )
    expect($('.curated-start-list a').attr('href')).toBe(
      '/experiment/made-up-1'
    )
    expect($('.curated-start-list b').text()).toBe('No page yet')
    expect($('.curated-start-closing').text()).toBe('Then stop.')
    expect($('.curated-note').text()).toBe('A made-up note.')
  })

  test('names a start whose experiment has no page, such as a hidden card, without a link', async () => {
    const content = homeContent()
    content.kinds.experiment = content.kinds.experiment.filter(
      ({ key }) => key !== 'made-up-1'
    )
    backend.get.mockResolvedValue({ statusCode: 200, payload: content })

    const { $ } = await home()

    expect($('.curated-start-list a')).toHaveLength(0)
    expect(texts($, '.curated-start-list b')).toEqual([
      'A made-up experiment',
      'No page yet'
    ])
  })

  test('shows the voices with their questions, and everyone else as faces', async () => {
    const { $ } = await home()

    expect($('#stories-signpost-title').text()).toBe(
      'The made-up ideas started with a made-up conversation.'
    )
    expect($('#stories-signpost-title mark').text()).toBe(
      'a made-up conversation'
    )
    expect(texts($, '.stories-voice-bubble')).toEqual(['A voice“Is it real?”'])
    expect($('.stories-voice img').attr('src')).toBe(
      '/media/made-up-voice-key.png'
    )
    expect(
      $('.stories-signpost-faces img')
        .map((_i, el) => $(el).attr('src'))
        .get()
    ).toEqual(['/media/made-up-face-key.png'])
    expect($('.stories-signpost-voices').attr('aria-hidden')).toBe('true')
  })

  test('counts the live ideas, and shows the first suggested starts as numbered on the chart', async () => {
    const { $ } = await home()

    expect($('#investment-signpost-title').text()).toBe(
      'From 3 made-up ideas to a first made-up few.'
    )
    expect(
      $('.investment-signpost-starts > span')
        .map((_i, el) => `${$(el).attr('class')} ${$(el).text()}`)
        .get()
    ).toEqual([
      'colour-blue 2The second made-up canvas',
      'colour-green 1The first made-up canvas'
    ])
  })

  test('shows a card for each area, counting its cards or entries', async () => {
    const { $ } = await home()
    const cards = $('.area-index-card')

    expect(cards.map((_i, el) => $(el).attr('href')).get()).toEqual([
      '/area/made-up-sequence',
      '/area/made-up-themes'
    ])
    expect(cards.first().hasClass('colour-coral')).toBe(true)
    expect(texts($, '.area-index-standfirst')).toEqual([
      'A made-up standfirst. And a second paragraph.',
      'Made-up themes.'
    ])
    expect(texts($, '.area-index-meta span')).toEqual([
      '2 made-up cards',
      '2 made-up entries'
    ])
  })

  test('says card and entry for one', async () => {
    const content = homeContent()
    content.kinds.experiment = [experiment(3, 'made-up-sequence')]
    content.kinds.area[1] = {
      ...content.kinds.area[1],
      data: {
        ...content.kinds.area[1].data,
        groups: [
          { name: 'One', note: 'Made up.', entries: [{ title: 'Made up' }] }
        ]
      }
    }
    backend.get.mockResolvedValue({ statusCode: 200, payload: content })

    const { $ } = await home()

    expect(texts($, '.area-index-meta span')).toEqual([
      '1 made-up card',
      '1 made-up entry'
    ])
  })

  test('fails, naming the key, when a voice is not a person', async () => {
    const content = homeContent()
    content.items['pack/pack'].data.landing.voices = ['nobody']
    backend.get.mockResolvedValue({ statusCode: 200, payload: content })

    const { response } = await home()

    expect(response.statusCode).toBe(statusCodes.internalServerError)
  })

  test('shows the error page when the backend fails', async () => {
    backend.get.mockResolvedValue({ statusCode: 503, payload: null })

    const { response } = await home()

    expect(response.statusCode).toBe(502)
  })

  test('leaves out a voice with no question, who is not a face either', async () => {
    const content = homeContent()
    content.items['pack/pack'].data.landing.voices = [
      'made-up-face',
      'made-up-voice'
    ]
    backend.get.mockResolvedValue({ statusCode: 200, payload: content })

    const { $ } = await home()

    expect(texts($, '.stories-voice-role')).toEqual(['A voice'])
    expect($('.stories-signpost-faces img')).toHaveLength(0)
  })
})
