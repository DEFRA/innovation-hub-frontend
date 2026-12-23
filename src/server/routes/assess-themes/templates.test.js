import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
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
  pageTitle: 'Made-up themes',
  pageDescription: 'A made-up description',
  heroTitle: 'Two made-up themes.',
  heroIntro: 'Made-up ideas sit together.',
  jumpLinksAriaLabel: 'Jump to a made-up theme',
  themeLabel: 'Made-up theme',
  themeExperimentCountOne: '{{experimentCount}} made-up idea',
  themeExperimentCountOther: '{{experimentCount}} made-up ideas',
  thumbnailAriaLabel:
    'Open made-up idea {{experimentNumber}}: {{experimentTitle}} in a new tab',
  thumbnailExperimentLabel: 'Idea',
  noteHeading: 'Made-up themes are not a shortlist.',
  noteText: 'Each made-up idea appears once.'
}

const theme = (key, ideas) =>
  madeUpItem('theme', key, {
    title: `Made-up ${key}`,
    summary: `A made-up summary of ${key}.`,
    ideas
  })

const kinds = {
  originalExperiment: [
    madeUpOriginal(1, { cardColour: 'cyan', horizon: 'Later' }),
    madeUpOriginal(2),
    madeUpOriginal(3)
  ],
  theme: [theme('roots', [3, 1]), theme('branches', [2, 99])]
}

describe('/assess/themes', () => {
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
      payload: madeUpAssessView('assess-themes', text, kinds)
    })
  })

  async function open() {
    const response = await server.inject({
      url: '/assess/themes',
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  test('reads the page by its address, with the themes and ideas', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/assess/themes')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining(['theme', 'originalExperiment'])
    )
  })

  test('marks its own link in the assess pages’ header', async () => {
    const $ = await open()

    expect(
      $('.theme-page > header.site-header [aria-current="page"]').attr('href')
    ).toBe('/assess/themes')
  })

  test('links to each theme, numbered, from a named navigation', async () => {
    const $ = await open()
    const nav = $('nav.theme-jump-links')

    expect(nav.attr('aria-label')).toBe('Jump to a made-up theme')
    expect(
      nav
        .find('a')
        .map((_i, el) => $(el).attr('href'))
        .get()
    ).toEqual(['#theme-roots', '#theme-branches'])
    expect(texts($, 'nav.theme-jump-links a')).toEqual([
      '01Made-up roots',
      '02Made-up branches'
    ])
  })

  test('shows each theme’s ideas in the theme’s order, counted, leaving out ideas not in the pack', async () => {
    const $ = await open()

    expect(texts($, '#theme-roots .theme-thumbnail h3')).toEqual([
      'Made-up idea 3',
      'Made-up idea 1'
    ])
    expect(texts($, '#theme-branches .theme-thumbnail h3')).toEqual([
      'Made-up idea 2'
    ])
    expect(texts($, '.theme-row-heading > span')).toEqual([
      '2 made-up ideas',
      '1 made-up idea'
    ])
    expect(texts($, '.theme-row-number')).toEqual(['01', '02'])
  })

  test('shows each idea as a card that opens in a new tab and says so', async () => {
    const $ = await open()
    const card = $('#theme-roots .theme-thumbnail').eq(1)

    expect(card.attr('class')).toBe('theme-thumbnail colour-cyan')
    expect(card.attr('href')).toBe('/experiment/01-made-up-idea')
    expect(card.attr('target')).toBe('_blank')
    expect(card.attr('rel')).toBe('noopener noreferrer')
    // Named by what it shows, so its name holds its visible words (WCAG 2.5.3)
    expect(card.attr('aria-label')).toBeUndefined()
    expect(card.find('.theme-thumbnail-topline strong').text()).toBe('01')
    expect(card.find('.theme-thumbnail-illustration img').attr('src')).toBe(
      '/media/drawing-original-1.svg'
    )
    expect(card.find('.theme-thumbnail-illustration img').attr('alt')).toBe('')
    expect(card.find('.theme-thumbnail-footer span').first().text()).toBe(
      'Later'
    )
  })
})
