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
  pageTitle: 'Made-up people',
  pageDescription: 'A made-up description',
  heroTitle: 'What does this made-up person need?',
  heroIntro: 'Made-up people have made-up questions.',
  rosterHeading: 'Two made-up people.',
  rosterMatchCountOne: '{{answerCount}} made-up match',
  rosterMatchCountOther: '{{answerCount}} made-up matches',
  profileGroupLine: '{{group}} / {{descriptor}}',
  profilePortraitAlt: 'A made-up portrait of {{personaName}}',
  profileQuestion: '«{{question}}»',
  answersHeading: 'Made-up answers',
  answersIntro: 'These made-up ideas answer it.',
  experimentLinkAriaLabel:
    'Open made-up idea {{experimentNumber}}: {{experimentTitle}} in a new tab',
  experimentLabel: 'Idea {{experimentNumber}}',
  experimentLinkText: 'Open the made-up idea',
  noteHeading: 'A made-up caution.',
  noteText: 'Check made-up links with made-up people.'
}

const match = (idea, fit, note = `A made-up note on ${idea}.`) => ({
  idea,
  fit,
  basis: 'Made up',
  note
})

const persona = (key, data) =>
  madeUpItem(
    'persona',
    key,
    {
      name: `Made-up ${key}`,
      descriptor: 'A made-up role',
      group: 'Made-up group',
      question: `What would ${key} ask?`,
      image: `media/personas/${key}.png`,
      ...data
    },
    { [`media/personas/${key}.png`]: `/media/${key}-key.png` }
  )

const kinds = {
  horizon: madeUpAssessment.horizons,
  originalExperiment: [
    madeUpOriginal(1, { horizon: 'Later', cardColour: 'pink' }),
    madeUpOriginal(2),
    madeUpOriginal(3)
  ],
  persona: [
    persona('grower', {
      matches: [
        match(1, 'answers', '★ A starred made-up note.'),
        match(2, 'answers'),
        match(3, 'helps')
      ]
    }),
    persona('checker', { matches: [match(3, 'answers'), match(99, 'helps')] })
  ]
}

describe('/assess/personas', () => {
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
      payload: madeUpAssessView('assess-personas', text, kinds)
    })
  })

  async function open() {
    const response = await server.inject({
      url: '/assess/personas',
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  test('reads the page by its address, with the people, ideas and horizons', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/assess/personas')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining(['persona', 'originalExperiment', 'horizon'])
    )
  })

  test('marks its own link in the assess pages’ header', async () => {
    const $ = await open()

    expect(
      $('.persona-page > header.site-header [aria-current="page"]').attr('href')
    ).toBe('/assess/personas')
  })

  test('lists each person, numbered, linking to their section, counting their direct matches', async () => {
    const $ = await open()
    const links = $('.persona-roster-link')

    expect(links.map((_i, el) => $(el).attr('href')).get()).toEqual([
      '#persona-grower',
      '#persona-checker'
    ])
    expect(texts($, '.persona-roster-number')).toEqual(['01', '02'])
    expect(texts($, '.persona-roster-link small')).toEqual([
      '2 made-up matches',
      '1 made-up match'
    ])
    // The roster's portrait is decorative: the name follows it
    expect(links.first().find('img').attr('src')).toBe('/media/grower-key.png')
    expect(links.first().find('img').attr('alt')).toBe('')
  })

  test('gives each person a section with their portrait, line and question', async () => {
    const $ = await open()
    const section = $('#persona-grower')

    expect(section.find('.persona-profile-portrait span').text()).toBe('01')
    expect(section.find('.persona-profile-portrait img').attr('alt')).toBe(
      'A made-up portrait of Made-up grower'
    )
    expect(section.find('.persona-profile-copy p').text()).toBe(
      'Made-up group / A made-up role'
    )
    expect(section.find('h2').text()).toBe('Made-up grower')
    expect(section.find('blockquote').text()).toBe('«What would grower ask?»')
  })

  test('shows the ideas that answer the question, in horizon order, without a note’s star', async () => {
    const $ = await open()
    const cards = $('#persona-grower .persona-experiment')

    expect(texts($, '#persona-grower .persona-experiment h4')).toEqual([
      'Made-up idea 2',
      'Made-up idea 1'
    ])
    expect(cards.eq(1).attr('class')).toBe('persona-experiment colour-pink')
    expect(cards.eq(1).attr('href')).toBe('/experiment/01-made-up-idea')
    expect(cards.eq(1).attr('target')).toBe('_blank')
    expect(cards.eq(1).attr('rel')).toBe('noopener noreferrer')
    // Named by what it shows, so its name holds its visible words (WCAG 2.5.3)
    expect(cards.eq(1).attr('aria-label')).toBeUndefined()
    expect(
      texts($, '#persona-grower .persona-experiment-topline span').slice(2)
    ).toEqual(['Idea 01', 'Later'])
    expect(cards.eq(1).find('p').text()).toBe('A starred made-up note.')
    expect(texts($, '#persona-checker .persona-experiment h4')).toEqual([
      'Made-up idea 3'
    ])
  })
})
