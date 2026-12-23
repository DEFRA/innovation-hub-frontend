import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import { madeUpItem, madeUpView } from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

const text = {
  metaTitle: 'Made-up challenges',
  metaDescription: 'A made-up description',
  headerWordmark: 'Made-up pack',
  headerHomeLabel: 'Made-up pack home',
  navLabel: 'Made-up navigation',
  navLinkTexts: ['Ideas', 'Assess', 'Challenges', 'Export'],
  heroEyebrow: 'Made-up challenge',
  heroTitle: 'The made-up thread breaks.',
  threadLabel: 'Made-up thread',
  threadIntro: 'It breaks in made-up places.',
  threadSteps: ['KNOW', 'USE'],
  threadOutro: 'Made-up lenses.',
  causesEyebrow: 'Made-up causes',
  causesHeading: 'What causes it, made up?',
  causeTitles: ['Plain', 'With bullets', 'With roles', 'Emphasised', 'Quoted'],
  cause1Paragraphs: ['A plain made-up cause.'],
  cause2Paragraphs: ['Found by:'],
  cause2Bullets: ['made-up people', 'made-up checks'],
  cause3Paragraphs: ['At every made-up level.'],
  cause3IntegrationRoles: ['Farmer', 'Officer'],
  cause3IntegrationWork: ['made-up archive', 'made-up PDFs'],
  cause4Paragraphs: ['Made-up activity.'],
  cause4Emphasis: 'Activity over consequence, made up.',
  cause5Paragraphs: ['As one made-up worker said.'],
  cause5Quote: 'Nobody sees the made-up whole.',
  leverageEyebrow: 'Made-up leverage',
  leverageHeading: 'Where is the made-up leverage?',
  leverageColumnHeadings: ['Made-up point', 'Made-up impact', 'Made-up why'],
  leveragePoints: ['Connect it', 'Check it early'],
  leverageImpacts: ['Very high', 'High'],
  leverageWhys: ['It is made up', 'It is early'],
  framingsEyebrow: 'Made-up framing',
  framingsHeading: 'Rather than asking a made-up question?',
  framings: ['How might it be made up?', 'How might it be real?']
}

describe('/challenges', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  function answer(changes = {}) {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpView({
        page: madeUpItem('page', 'challenges', {
          text: { ...text, ...changes }
        })
      })
    })
  }

  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
    answer()
  })

  async function open(status = 200) {
    const response = await server.inject({
      url: '/challenges',
      auth: signedIn()
    })
    expect(response.statusCode).toBe(status)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  test('has the static header and the thread', async () => {
    const $ = await open()

    expect($('header.site-header nav a')).toHaveLength(4)
    expect($('.thread-panel').attr('aria-label')).toBe('Made-up thread')
    expect(texts($, '.thread-panel li')).toEqual(['KNOW', 'USE'])
  })

  test('numbers the causes, each with what it adds', async () => {
    const $ = await open()

    expect(texts($, '.cause-card .section-number')).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05'
    ])
    const card = (number) => $('.cause-card').eq(number - 1)
    expect(card(1).find('ul, dl, blockquote, .cause-emphasis')).toHaveLength(0)
    expect(card(2).find('.cause-bullets li')).toHaveLength(2)
    expect(texts($, '.cause-card:nth-child(3) .integration-list div')).toEqual([
      'Farmer made-up archive',
      'Officer made-up PDFs'
    ])
    expect(card(4).find('p.cause-emphasis').text()).toBe(
      'Activity over consequence, made up.'
    )
    expect(card(5).find('blockquote').text()).toBe(
      'Nobody sees the made-up whole.'
    )
  })

  test('colours each leverage point by its impact, labelling cells for small screens', async () => {
    const $ = await open()

    expect(texts($, '.leverage-table tbody th')).toEqual([
      'Connect it',
      'Check it early'
    ])
    expect(
      $('.impact-pill')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual(['impact-pill impact-very-high', 'impact-pill impact-high'])
    expect(
      $('.leverage-table tbody tr')
        .first()
        .find('td')
        .map((_i, el) => $(el).attr('data-label'))
        .get()
    ).toEqual(['Made-up impact', 'Made-up why'])
  })

  test('numbers the other framings', async () => {
    const $ = await open()

    expect(texts($, '.framing-grid article')).toEqual([
      '01 How might it be made up?',
      '02 How might it be real?'
    ])
  })

  test('refuses an impact the table has no colour for', async () => {
    answer({ leverageImpacts: ['Medium', 'High'] })

    await open(500)
  })
})
