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
  metaTitle: 'A made-up check',
  metaDescription: 'A made-up description',
  heroTitle: 'Checked against a made-up pipeline',
  summaryLabel: 'Made-up summary',
  sourcesText: 'Checked against the {{sources}}. {{caveat}}',
  sourcesJoin: ' and the ',
  notPlacedReason: 'Made-up not placed',
  filterLegend: 'Made-up show',
  filterAllLabel: 'All made-up ideas',
  filterApplyButton: 'Made-up apply',
  countStatus: 'Showing {{shownCount}} of {{totalCount}} made-up ideas',
  tableCaption: '{{areaName}}: {{ideaCount}} made-up ideas',
  tableHeadings: ['No.', 'Made-up idea', 'Made-up check', 'Made-up closest'],
  ideaNumber: '#{{ideaId}}',
  setAsidePlace: 'Set aside: {{reason}}',
  groupedPlace: 'Grouped: {{canvasName}}',
  showFindingButton: 'What we made up',
  hideFindingButton: 'Hide what we made up',
  noClosestDash: '–',
  noClosestHidden: 'None',
  moreCount: '+{{moreCount}} more',
  findingHeading: 'What we made up',
  noRelatedHeading: 'Related made-up work',
  noRelatedText: 'Nothing made up.'
}

const check = madeUpItem('pipelineCheck', 'pipeline-check', {
  ratings: {
    coordinate: { label: 'Made-up overlap', hint: 'Join up.' },
    check: { label: 'Made-up partial', hint: 'Check scope.' },
    clear: { label: 'Made-up clear', hint: 'Nothing.' }
  },
  relations: {
    related: 'Made-up similar',
    depends: 'Made-up depends',
    route: 'Made-up route'
  },
  sources: {
    checkedOn: '2026-12-16',
    sources: ['made-up pipeline', 'made-up roadmap'],
    caveat: 'Made up only.'
  }
})

const investment = madeUpItem('investment', 'investment', {
  setAsideReasons: [{ key: 'in-flight', name: 'Made-up in flight' }]
})

const experiment = (id, area) =>
  madeUpItem('experiment', `made-up-${id}`, {
    id,
    area,
    title: `Made-up ${id}`
  })

const note = (id, rating, work = []) =>
  madeUpItem('pipelineNote', String(id), {
    rating,
    summary: `A made-up finding for ${id}.`,
    work,
    next: 'Made up.'
  })

const initiative = (key) =>
  madeUpItem('pipelineInitiative', key, {
    title: `Made-up ${key}`,
    stage: 'Made-up stage',
    detail: 'Made up.'
  })

const kinds = {
  // Idea 3 is also an entry of the made-up themes area's group, so it shows once, under its area
  experiment: [
    experiment(2, 'made-up-sequence'),
    experiment(1, 'made-up-sequence'),
    experiment(3, 'made-up-themes'),
    experiment(4, 'made-up-sequence')
  ],
  pipelineNote: [
    note(1, 'coordinate', [
      { initiative: 'route-in', relation: 'route' },
      { initiative: 'platform', relation: 'depends' },
      { initiative: 'twin', relation: 'related' }
    ]),
    note(2, 'clear'),
    note(3, 'check', [{ initiative: 'platform', relation: 'depends' }])
  ],
  pipelineInitiative: [
    initiative('twin'),
    initiative('platform'),
    initiative('route-in')
  ],
  canvas: [
    madeUpItem('canvas', 'toolkit', {
      name: 'Made-up toolkit',
      ideas: [1, 3],
      colour: 'lavender'
    })
  ],
  setAside: [madeUpItem('setAside', '2', { reason: 'in-flight', note: 'x' })]
}

describe('/how-we-got-here/pipeline-check', () => {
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
        page: madeUpItem('page', 'how-we-got-here-pipeline-check', { text }),
        items: {
          'investment/investment': investment,
          'pipelineCheck/pipeline-check': check
        },
        kinds
      })
    })
  })

  async function open(query = '') {
    const response = await server.inject({
      url: `/how-we-got-here/pipeline-check${query}`,
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  test('reads the page by its address, with the check, the notes and their work', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/how-we-got-here/pipeline-check')
    expect(query.getAll('item')).toContain('pipelineCheck/pipeline-check')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining([
        'pipelineNote',
        'pipelineInitiative',
        'canvas',
        'setAside',
        'experiment'
      ])
    )
  })

  test('sums up each rating across the live ideas, most serious first, with the sources', async () => {
    const $ = await open()

    expect(texts($, '.investment-pipeline-summary li')).toEqual([
      '1 Made-up overlap Join up.',
      '1 Made-up partial Check scope.',
      '1 Made-up clear Nothing.'
    ])
    expect($('.investment-small').text()).toBe(
      'Checked against the made-up pipeline and the made-up roadmap. Made up only.'
    )
    expect($('.curated-back-link').attr('href')).toBe(
      '/how-we-got-here#canvases'
    )
  })

  test('lists each idea with a note once, under its area, in number order', async () => {
    const $ = await open()

    expect(texts($, '.pt-area h2')).toEqual([
      '01 Made-up sequence',
      '02 Made-up themes'
    ])
    expect(
      $('.pt-area')
        .first()
        .find('tbody > tr:not(.pt-detail)')
        .map((_i, el) => el.attribs.id)
        .get()
    ).toEqual(['idea-1', 'idea-2'])
    expect($('#idea-1 .pt-idea-body a').attr('href')).toBe(
      '/experiment/made-up-1'
    )
    expect($('caption').first().text()).toBe(
      'Made-up sequence: 2 made-up ideas'
    )
    expect($('.pt-count').text()).toBe('Showing 3 of 3 made-up ideas')
  })

  test('says where each idea went: grouped onto a canvas, or set aside', async () => {
    const $ = await open()

    expect($('#idea-1 .pc-place').attr('class')).toBe('pc-place tone-lavender')
    expect($('#idea-1 .pc-place').text()).toBe('Grouped: Made-up toolkit')
    expect($('#idea-2 .pc-place').attr('class')).toBe('pc-place is-aside')
    expect($('#idea-2 .pc-place').text()).toBe('Set aside: Made-up in flight')
  })

  test('shows the closest work: similar work first, then what it depends on, never for a clear idea', async () => {
    const $ = await open()

    expect(texts($, '#idea-1 .pt-col-closest')).toEqual([
      'Made-up twin Made-up stage +2 more'
    ])
    expect(texts($, '#idea-3 .pt-col-closest')).toEqual([
      'Made-up platform Made-up stage'
    ])
    expect(texts($, '#idea-2 .pt-col-closest')).toEqual(['– None'])
  })

  test('puts every finding in the page, its work grouped by how it relates', async () => {
    const $ = await open()

    expect($('tr.pt-detail')).toHaveLength(3)
    expect($('tr.pt-detail[hidden]')).toHaveLength(0)
    expect($('.pt-more')).toHaveLength(0)
    expect(texts($, '#idea-1-detail .pt-rel h3')).toEqual([
      'Made-up similar',
      'Made-up depends',
      'Made-up route'
    ])
    expect(texts($, '#idea-2-detail .pt-rel')).toEqual([
      'Related made-up work Nothing made up.'
    ])
  })

  test('marks the table for its script, with the buttons’ words', async () => {
    const $ = await open()

    const root = $('[data-module="pipeline-table"]')
    expect(root.attr('data-show-text')).toBe('What we made up')
    expect(root.attr('data-hide-text')).toBe('Hide what we made up')
    expect($('.pt').attr('data-module')).toBe('filters')
  })

  test('filters by rating from the address, as a GET form with every rating', async () => {
    const $ = await open('?rating=check')

    const form = $('form[data-filters-region="filter"]')
    expect([form.attr('action'), form.attr('method')]).toEqual([
      '/how-we-got-here/pipeline-check',
      'get'
    ])
    expect(
      form
        .find('input[name="rating"]')
        .map((_i, el) => el.attribs.value)
        .get()
    ).toEqual(['', 'coordinate', 'check', 'clear'])
    expect(form.find('input:checked').val()).toBe('check')
    expect(texts($, '.pt-filter label.is-on')).toEqual(['Made-up partial'])
    expect(form.find('button[data-filters-apply]').text()).toBe('Made-up apply')
    expect(texts($, '.pt-area h2')).toEqual(['02 Made-up themes'])
    expect($('.pt-count').text()).toBe('Showing 1 of 3 made-up ideas')
  })

  test('ignores a rating it does not know', async () => {
    const $ = await open('?rating=made-up')

    expect($('input[name="rating"]:checked').val()).toBe('')
    expect($('.pt-count').text()).toBe('Showing 3 of 3 made-up ideas')
  })
})
