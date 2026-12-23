import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import { madeUpItem, madeUpView } from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

const paragraph = (...content) => [{ type: 'paragraph', content }]
const list = (...items) => [
  {
    type: 'list',
    ordered: false,
    items: items.map((content) => paragraph(...content))
  }
]
const nine = (name) =>
  Array.from({ length: 9 }, (_item, index) => `${name} ${index + 1}`)

// Made-up copy: a word for each single piece, and lists where the page needs them
const single = [
  'metaTitle',
  'metaDescription',
  'headerWordmark',
  'headerHomeLabel',
  'navLabel',
  'heroEyebrow',
  'heroTitle',
  'heroText',
  'coreColoursHeading',
  'paletteHeading',
  'swatchSample',
  'doLabel',
  'doText',
  'dontLabel',
  'dontText',
  'typographyLede',
  'spacingHeading',
  'radiusHeading',
  'radiusCardValue',
  'radiusCardToken',
  'radiusPillSample',
  'radiusNote',
  'borderHeading',
  'borderCaption',
  'elevationLede',
  'componentsLede',
  'cardHeading',
  'compactCardHeading',
  'chipsHeading',
  'capabilityHeading',
  'invertedHeading',
  'invertedSample',
  'anatomyHeading',
  'anatomyLede',
  'anatomyCaption',
  'heroSpecimenHeading',
  'heroSpecimenEyebrow',
  'heroSpecimenTitle',
  'heroSpecimenRoleNote',
  'washesHeading',
  'washSample',
  'evidenceHeading',
  'smallestHeading',
  'smallestSampleTitle',
  'smallestSampleText',
  'writingRulesHeading',
  'illustrationNote',
  'motionLede',
  'motionCaption',
  'accessibilityLede',
  'dreamBigCardLabel',
  'cardExploreText'
]

const text = {
  ...Object.fromEntries(single.map((key) => [key, `Made-up ${key}`])),
  navLinkTexts: ['Ideas', 'Assess', 'Challenges', 'Export', 'Guide'],
  sectionNumbers: nine('No.'),
  sectionTitles: nine('Section'),
  coreColourTokens: ['--background', '--muted'],
  coreColourValues: ['#000001', '#000002'],
  coreColourRoles: ['Made-up ground', 'Made-up quiet'],
  paletteTokens: ['coral', 'blue'],
  paletteValues: ['#000003', '#000004'],
  paletteTokenText: '--{{token}}',
  paletteClassText: '.colour-{{token}}',
  typeSpecimenLabels: ['Made-up big', 'Made-up small'],
  typeSpecimenSamples: ['Big sample', 'Small sample'],
  spacingTokens: ['--space-xs', '--space-2xl'],
  spacingValues: ['0.1rem', '9rem'],
  spacingLabels: ['xs', '2xl'],
  spacingTooltip: '{{token}} is {{value}}',
  borderColumnHeadings: ['Weight', 'Use'],
  borderWeights: ['3px'],
  borderUses: ['Made-up frames'],
  elevationLabels: ['Low', 'High'],
  elevationDetails: ['1px', '9px'],
  chipSamples: ['Plain', 'On', 'Text', 'Off'],
  anatomyColumnHeadings: ['No.', 'Title', 'Field'],
  anatomyNumbers: ['01'],
  anatomyTitles: ['Made-up title'],
  anatomyFields: ['madeUp'],
  washAreaNames: ['Made-up area'],
  washColours: ['green'],
  washTokenText: '--{{colour}}',
  evidenceSamples: ['Made-up evidence'],
  motionColumnHeadings: ['Name', 'Timing', 'Use'],
  motionNames: ['Made-up move'],
  motionTimings: ['1s ease'],
  motionDetails: ['moves'],
  cardSpecimenKeys: ['02-made-up-standard', '25-made-up-big'],
  dreamBigTag: 'MADE-UP BIG',
  cardKicker: 'Made-up experiment {{number}}',
  cardLinkLabel: 'Open made-up experiment {{number}}: {{title}}',
  capabilityStripLabel: 'Made-up capabilities: {{capabilities}}',
  capabilityJoin: ' and ',
  capabilityDemo: ['KNOW', 'USE']
}

const note = (name) =>
  paragraph(
    { text: `Made-up ${name} with ` },
    {
      text: `<${name}>`,
      code: true
    }
  )

const prose = {
  ...Object.fromEntries(
    [
      'colourLede',
      'paletteLede',
      'monoRuleNote',
      'spacingNote',
      'cardNote',
      'experimentPageLede',
      'heroSpecimenLede',
      'backLinkNote',
      'evidenceNote',
      'illustrationLede',
      'chipsNote',
      'liveExampleNote',
      'motionNote'
    ].map((key) => [key, note(key)])
  ),
  capabilityNote: paragraph({ text: 'All {{capabilityCount}} made up.' }),
  writingRules: list(
    [{ text: 'Hedge, made up' }],
    [{ text: 'Use ' }, { text: 'code', code: true }]
  ),
  accessibilityCommitments: list([{ text: 'Focus, made up' }])
}

function idea(key, data) {
  const drawing = `media/illustrations/${data.drawing}.svg`
  return madeUpItem(
    'originalExperiment',
    key,
    {
      title: `Made-up idea ${data.id}`,
      proposition: 'A made-up proposition.',
      primaryTags: ['Made-up tag'],
      horizon: 'Now -> Later',
      cardVariant: 'b',
      cardColour: 'cyan',
      illustration: drawing,
      ...data
    },
    { [drawing]: `/media/${data.drawing}.svg` }
  )
}

const ideas = [
  idea('02-made-up-standard', { id: 2, drawing: 'web' }),
  idea('25-made-up-big', {
    id: 25,
    drawing: 'arch',
    cardColour: 'pink',
    primaryTags: ['MADE-UP BIG', 'Made-up tag'],
    whatIf: 'made-up things could happen?'
  }),
  idea('07-made-up-other', { id: 7, drawing: 'web' })
]

const capabilities = ['KNOW', 'REMEMBER', 'USE'].map((name) =>
  madeUpItem('capability', name.toLowerCase(), { name })
)

describe('/styleguide', () => {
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
        page: madeUpItem('page', 'styleguide', {
          text: { ...text, ...changes },
          prose
        }),
        kinds: { originalExperiment: ideas, capability: capabilities }
      })
    })
  }

  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
    answer()
  })

  async function open(status = 200) {
    const response = await server.inject({
      url: '/styleguide',
      auth: signedIn()
    })
    expect(response.statusCode).toBe(status)
    return load(response.result)
  }

  const all = ($, selector, read = (el) => $(el).text().trim()) =>
    $(selector)
      .map((_i, el) => read(el))
      .get()

  test('reads the page, the original ideas and the capabilities', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/styleguide')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining(['originalExperiment', 'capability'])
    )
  })

  test('has its own stylesheet, the static header with a link to itself, and no inline styles', async () => {
    const $ = await open()

    expect($('link[href*="styleguide"]')).toHaveLength(1)
    expect(
      all($, 'header.site-header nav a', (el) => $(el).attr('href'))
    ).toEqual([
      '/#experiments',
      '/assess',
      '/challenges',
      '/publication',
      '/styleguide'
    ])
    expect($('header.site-header [aria-current]')).toHaveLength(0)
    expect($('.sg-page main')).toHaveLength(1)
    expect($('body [style]')).toHaveLength(0)
  })

  test('lists its numbered sections, each with an anchor', async () => {
    const $ = await open()

    expect(all($, '.sg-toc a', (el) => $(el).attr('href'))).toEqual([
      '#colour',
      '#typography',
      '#space',
      '#elevation',
      '#components',
      '#curated-detail',
      '#illustration',
      '#motion',
      '#accessibility'
    ])
    expect(all($, '.sg-section > .section-number')).toEqual(nine('No.'))
    expect($('#motion h2').text()).toBe('Section 8')
  })

  test('shows its notes with their code', async () => {
    const $ = await open()

    expect($('#colour p.sg-lede').first().html()).toBe(
      'Made-up colourLede with <code>&lt;colourLede&gt;</code>'
    )
    expect($('#components p.sg-note').last().text()).toBe('All 3 made up.')
    expect(all($, '.sg-curated-rules li')).toEqual([
      'Hedge, made up',
      'Use code'
    ])
    expect($('.sg-curated-rules code').text()).toBe('code')
    expect(all($, '.sg-commitments li')).toEqual(['Focus, made up'])
  })

  test('draws each swatch with the site’s classes', async () => {
    const $ = await open()

    expect(
      all($, '#colour .sg-swatch-chip', (el) => $(el).attr('class'))
    ).toEqual([
      'sg-swatch-chip sg-chip-background',
      'sg-swatch-chip sg-chip-muted',
      'sg-swatch-chip sg-swatch-sample colour-coral',
      'sg-swatch-chip sg-swatch-sample colour-blue'
    ])
    expect(all($, '#colour .sg-swatch-proof')).toEqual([
      'Made-up ground',
      'Made-up quiet',
      '.colour-coral',
      '.colour-blue'
    ])
    expect($('#curated-detail .sg-swatch-chip').attr('class')).toBe(
      'sg-swatch-chip colour-green'
    )
    expect($('#curated-detail .sg-swatch strong').text()).toBe('Made-up area')
  })

  test('sets each specimen, spacing bar and shadow by class', async () => {
    const $ = await open()

    expect(all($, '.sg-specimen-sample', (el) => $(el).attr('class'))).toEqual([
      'sg-specimen-sample sg-specimen-1',
      'sg-specimen-sample sg-specimen-2'
    ])
    expect(
      all(
        $,
        '.sg-space-bar',
        (el) => `${$(el).attr('class')} | ${$(el).attr('title')}`
      )
    ).toEqual([
      'sg-space-bar sg-space-xs | --space-xs is 0.1rem',
      'sg-space-bar sg-space-2xl | --space-2xl is 9rem'
    ])
    expect(
      all($, '.sg-elevation-grid > div', (el) => $(el).attr('class'))
    ).toEqual([
      'sg-elevation-tile sg-shadow-1',
      'sg-elevation-tile sg-shadow-2'
    ])
  })

  test('shows the specimen cards from their original ideas', async () => {
    const $ = await open()

    const cards = $('.experiment-card')
    expect(cards).toHaveLength(3)
    const [standard, big, compact] = cards.toArray().map((el) => $(el))
    expect(standard.attr('href')).toBe('/experiment/02-made-up-standard')
    expect(standard.attr('class')).toBe('experiment-card variant-b colour-cyan')
    expect(standard.attr('aria-label')).toBe(
      'Open made-up experiment 02: Made-up idea 2'
    )
    expect(standard.find('.card-kicker').text()).toBe('Made-up experiment 02')
    expect(standard.find('.card-illustration img').attr('src')).toBe(
      '/media/web.svg'
    )
    expect(standard.find('.what-if-line')).toHaveLength(0)
    expect(big.attr('class')).toBe(
      'experiment-card variant-b colour-pink is-dream-big'
    )
    expect(big.attr('data-label')).toBe('Made-up dreamBigCardLabel')
    expect(big.find('.what-if-line').text()).toBe(
      'Made-up dreamBigCardLabelmade-up things could happen?'
    )
    expect(compact.attr('class')).toContain('is-compact')
  })

  test('shows every capability, marking the demo’s as active', async () => {
    const $ = await open()

    const strip = $('.capability-strip')
    expect(strip.attr('role')).toBe('group')
    expect(strip.attr('aria-label')).toBe('Made-up capabilities: KNOW and USE')
    expect(all($, '.capability-strip > .capability.is-active')).toEqual([
      'KNOW',
      'USE'
    ])
    expect(all($, '.capability-strip > .capability')).toEqual([
      'KNOW',
      'REMEMBER',
      'USE'
    ])
  })

  test('shows each illustration the ideas use once, by name', async () => {
    const $ = await open()

    expect(all($, '.sg-illu-tile figcaption')).toEqual(['arch', 'web'])
    expect(all($, '.sg-illu-tile img', (el) => $(el).attr('alt'))).toEqual([
      '',
      ''
    ])
  })

  test.each([
    ['a colour the site does not have', { paletteTokens: ['coral', 'puce'] }],
    [
      'a card that is not an original idea',
      { cardSpecimenKeys: ['99-x', '25-made-up-big'] }
    ],
    ['a spacing step with no rule', { spacingLabels: ['xs', '3xl'] }]
  ])('refuses %s', async (_name, changes) => {
    answer(changes)

    await open(500)
  })
})
