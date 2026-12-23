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
  metaTitle: 'Made-up stories',
  metaDescription: 'A made-up description',
  backLinkText: '← Made-up back',
  backToTopLabel: 'Made-up top',
  heroEyebrow: 'Made-up eyebrow',
  heroTitle: 'Made-up ideas began with a made-up chat.',
  heroTitleHighlight: 'a made-up chat',
  heroStandfirst: 'A made-up standfirst.',
  whyEyebrow: 'Made-up why',
  whyHeading: 'Why it is made up',
  whyBody: 'Made up for people, and with users.',
  whyBodyHighlights: ['people', 'with users'],
  visionPeopleLabel: 'Made-up people we met',
  mapEyebrow: 'Made-up glance',
  mapHeading: 'Who made up what',
  mapHint: 'Scroll for more made-up people',
  mapTitle: 'A made-up map',
  mapBranchCaption: 'made-up what if',
  mapAreaLabel: 'MADE-UP AREA {{areaNumber}}',
  mapWildCardLabel: 'MADE-UP WILD CARD',
  mapAreaLinkLabel: '{{areaLabel}} {{areaName}}: made-up link',
  mapPersonLinkLabel: '{{personName}}, {{personRole}}',
  legendLabel: 'Made-up key',
  legendInspired: 'Made-up inspired',
  legendTied: 'Made-up tied',
  legendBranch: 'Made-up branch',
  lanesEyebrow: 'Made-up lanes eyebrow',
  lanesHeading: 'Made-up lanes',
  laneBranchNote: 'Made-up what if…',
  lanePeopleLabel: 'Made-up people behind {{areaName}}',
  personInspiredLabel: 'Made-up inspired by',
  personTiedLabel: 'Made-up affected',
  laneConnectorInspired: 'made-up inspired',
  laneConnectorBranch: 'made-up what if',
  laneAreaEyebrow: 'Made-up area {{areaNumber}}',
  laneWildCardEyebrow: 'Made-up wild card',
  laneWildCardTheme: 'Made-up wild theme',
  laneExperimentsLabelOne: 'The made-up idea',
  laneExperimentsLabelMany: 'Made-up ideas',
  backToPackLink: 'Back to the made-up pack'
}

const person = (key, data = {}) =>
  madeUpItem(
    'inspirationPerson',
    key,
    {
      name: `Made-up ${key}`,
      role: `Made-up role of ${key}`,
      portrait: `media/${key}.png`,
      ...data
    },
    { [`media/${key}.png`]: `/media/${key}-address.png` }
  )

const lane = (area, data) =>
  madeUpItem('inspirationLane', area, {
    area,
    theme: `Made-up theme of ${area}`,
    spark: `A made-up spark for ${area}.`,
    ...data
  })

const experiment = (id, title) =>
  madeUpItem('experiment', `made-up-${id}`, { id, title })

const kinds = {
  inspirationPerson: [
    person('asker', { question: 'Is it made up?', link: '/inspired-by/asker' }),
    person('grower'),
    person('maker')
  ],
  inspirationLane: [
    lane('made-up-sequence', {
      people: [
        { person: 'asker', link: 'inspired' },
        { person: 'maker', link: 'tied', below: true }
      ],
      ideas: [1, 2, 99],
      map: { x: 30, width: 220, lines: ['Made-up', 'sequence'] }
    }),
    lane('made-up-themes', {
      title: 'A made-up wild card',
      branchFrom: 'made-up-sequence',
      people: [{ person: 'grower', link: 'inspired' }],
      ideas: [2],
      map: { x: 300, width: 100, lines: ['Wild'] }
    })
  ],
  visionOutcome: [
    madeUpItem('visionOutcome', 'made-up-outcome', {
      outcome: 'A made-up outcome',
      people: ['grower', 'asker']
    })
  ],
  experiment: [experiment(1, 'Made-up one'), experiment(2, 'Made-up two')]
}

describe('/inspired-by', () => {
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
        page: { kind: 'page', key: 'inspired-by', data: { text } },
        kinds
      })
    })
  })

  async function open() {
    const response = await server.inject({
      url: '/inspired-by',
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  test('reads the page by its address, with the people, lanes, outcomes and ideas', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/inspired-by')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining([
        'inspirationPerson',
        'inspirationLane',
        'visionOutcome',
        'experiment'
      ])
    )
  })

  test('has the curated header, marking the stories and hiding on scroll, and remembers the reader’s place', async () => {
    const $ = await open()

    expect($('title').text()).toContain('Made-up stories')
    expect(
      $('.curated-pack.inspo-page > header').hasClass('hides-on-scroll')
    ).toBe(true)
    expect($('header [aria-current="page"]').attr('href')).toBe('/inspired-by')
    expect($('main').attr('data-module')).toBe('scroll-memory')
    expect($('main .back-to-top').attr('aria-label')).toBe('Made-up top')
    expect($('.area-hero-crumbs a').attr('href')).toBe('/')
  })

  test('marks the highlights inside their sentences', async () => {
    const $ = await open()

    expect($('h1').html()).toBe(
      'Made-up ideas began with <mark>a made-up chat</mark>.'
    )
    expect($('.inspo-why-intro p').last().html()).toBe(
      'Made up for <mark>people</mark>, and <mark>with users</mark>.'
    )
  })

  test('lists each outcome of the vision with its people’s portraits, named', async () => {
    const $ = await open()

    expect(texts($, '.inspo-vision-number')).toEqual(['01'])
    expect(
      $('.inspo-vision-people img')
        .map((_i, img) => [[$(img).attr('alt'), $(img).attr('src')]])
        .get()
    ).toEqual([
      ['Made-up grower', '/media/grower-address.png'],
      ['Made-up asker', '/media/asker-address.png']
    ])
  })

  describe('the connection map', () => {
    test('places each area, coloured as its area, with its number or as a wild card', async () => {
      const $ = await open()

      const boxes = $('.inspo-map-box')
      expect(boxes.first().attr('class')).toBe('inspo-map-box tone-coral')
      expect(boxes.first().attr('x')).toBe('30')
      expect(boxes.first().attr('width')).toBe('220')
      expect(boxes.last().attr('class')).toBe(
        'inspo-map-box tone-yellow is-branch'
      )
      expect(texts($, '.inspo-map-label')).toEqual([
        'MADE-UP AREA 01',
        'MADE-UP WILD CARD'
      ])
      expect(texts($, '.inspo-map-area-name')).toEqual([
        'Made-up',
        'sequence',
        'Wild'
      ])
      expect(
        $('.inspo-map-area')
          .map((_i, a) => [[$(a).attr('href'), $(a).attr('aria-label')]])
          .get()
      ).toEqual([
        [
          '#lane-made-up-sequence',
          'MADE-UP AREA 01 Made-up sequence: made-up link'
        ],
        ['#lane-made-up-themes', 'MADE-UP WILD CARD Wild: made-up link']
      ])
    })

    test('puts the people across the top, and a person marked below under their area', async () => {
      const $ = await open()

      const faces = $('.inspo-map-face')
        .map((_i, circle) => [[$(circle).attr('cx'), $(circle).attr('cy')]])
        .get()
      // Two across the top, at either end; the third under the first area's middle
      expect(faces).toEqual([
        ['75', '92'],
        ['1125', '92'],
        ['140', '548']
      ])
    })

    test('draws a thread from each person to each of their areas, and the branch between areas', async () => {
      const $ = await open()

      const threads = $('.inspo-map-person').first().find('.inspo-thread')
      expect(threads.attr('class')).toBe('inspo-thread is-inspired')
      expect(threads.find('.inspo-thread-ink').attr('d')).toBe(
        'M 75 208 C 75 272, 140 262, 140 324'
      )
      expect(threads.find('.inspo-thread-stitch')).toHaveLength(1)

      const tied = $('.inspo-map-person').last().find('.inspo-thread')
      expect(tied.attr('class')).toBe('inspo-thread is-tied')
      expect(tied.find('.inspo-thread-stitch')).toHaveLength(0)
      expect(tied.find('path').attr('d')).toBe('M 140 432 L 140 494')

      expect($('.inspo-map-branch path').attr('d')).toBe(
        'M 210 432 C 210 492, 350 492, 350 440'
      )
      expect($('.inspo-map-branch text').text()).toBe('made-up what if')
    })

    test('links each person to their story, or else to their place on the page', async () => {
      const $ = await open()

      expect(
        $('.inspo-map-person')
          .map((_i, a) => [[$(a).attr('href'), $(a).attr('aria-label')]])
          .get()
      ).toEqual([
        ['/inspired-by/asker', 'Made-up asker, Made-up role of asker'],
        ['#person-grower', 'Made-up grower, Made-up role of grower'],
        ['#person-maker', 'Made-up maker, Made-up role of maker']
      ])
      expect($('.inspo-map-person image').first().attr('href')).toBe(
        '/media/asker-address.png'
      )
      expect($('.inspo-map-person image').first().attr('clip-path')).toBe(
        'url(#inspo-clip-asker)'
      )
      expect($('#inspo-clip-asker circle').attr('r')).toBe('44')
    })

    test('splits a long name over two lines', async () => {
      const $ = await open()

      expect(
        texts($, '.inspo-map-person').map((name) => name.split(' '))
      ).toEqual([
        ['Made-up', 'asker'],
        ['Made-up', 'grower'],
        ['Made-up', 'maker']
      ])
      expect($('.inspo-map-person').first().find('text')).toHaveLength(2)
    })
  })

  describe('the lanes', () => {
    test('has a lane for each area, washed in its colour, with its people', async () => {
      const $ = await open()

      const first = $('#lane-made-up-sequence')
      expect(first.attr('class')).toBe('inspo-lane colour-wash-coral')
      expect(first.find('.inspo-people').attr('aria-label')).toBe(
        'Made-up people behind Made-up sequence'
      )
      expect(texts($, '#lane-made-up-sequence .inspo-person-role')).toEqual([
        'Made-up inspired by Made-up role of asker',
        'Made-up affected Made-up role of maker'
      ])
      expect(first.find('.inspo-person').last().hasClass('is-tied')).toBe(true)
      expect(first.find('#person-asker h3 a').attr('href')).toBe(
        '/inspired-by/asker'
      )
      expect(first.find('#person-asker blockquote').text()).toBe(
        '“Is it made up?”'
      )
      expect(first.find('#person-maker h3').text()).toBe('Made-up maker')
      expect(first.find('#person-maker blockquote')).toHaveLength(0)
    })

    test('names the area, links to it, and lists its ideas that have pages', async () => {
      const $ = await open()

      const area = $('#lane-made-up-sequence .inspo-area')
      expect(area.find('.inspo-area-eyebrow').html()).toBe(
        '<span>Made-up area 01</span> Made-up theme of made-up-sequence'
      )
      expect(area.find('h3 a').attr('href')).toBe('/area/made-up-sequence')
      expect(area.find('.inspo-spark mark').text()).toBe(
        'A made-up spark for made-up-sequence.'
      )
      expect(area.find('.inspo-experiments-label').text()).toBe('Made-up ideas')
      expect(texts($, '#lane-made-up-sequence .inspo-experiments a')).toEqual([
        '01Made-up one↗',
        '02Made-up two↗'
      ])
      expect(area.find('.inspo-experiments a').first().attr('href')).toBe(
        '/experiment/made-up-1'
      )
    })

    test('shows a wild card that grew from another area as a branch, leading to its idea', async () => {
      const $ = await open()

      const wild = $('#lane-made-up-themes')
      expect(wild.hasClass('is-branch')).toBe(true)
      expect(wild.find('.inspo-branch-note').text()).toBe('↳ Made-up what if…')
      expect(wild.find('.inspo-connector span').text()).toBe('made-up what if')
      expect(wild.find('.inspo-area-eyebrow').text()).toBe(
        'Made-up wild card Made-up wild theme'
      )
      expect(wild.find('h3 a').text()).toBe('A made-up wild card')
      expect(wild.find('h3 a').attr('href')).toBe('/experiment/made-up-2')
      expect(wild.find('.inspo-experiments-label').text()).toBe(
        'The made-up idea'
      )
    })
  })

  test('ends with its own footer, back to the pack', async () => {
    const $ = await open()

    expect($('main > footer.inspo-foot a').attr('href')).toBe('/')
    expect($('main > footer.inspo-foot a').text()).toBe(
      '← Back to the made-up pack'
    )
  })
})
