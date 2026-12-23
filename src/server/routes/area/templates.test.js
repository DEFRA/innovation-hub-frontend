import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpAreaView,
  madeUpCuratedExperiment as experiment
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// Made-up copy for the names the templates ask for
const text = {
  openExperimentText: 'Open the made-up experiment',
  sharedCardHome: 'Made up in {{areaName}}',
  sequenceFirstTier: 'The made-up foundation',
  sequenceFirstConnector: 'then made-up relationships',
  sequenceSecondTier: 'Then made-up extension',
  sequenceSecondConnectorOne: 'and this made-up thing',
  sequenceSecondConnectorMany: 'and these made-up things',
  sequenceThirdTierOne: 'Then this made-up one',
  sequenceThirdTierMany: 'Then these made-up ones',
  hubCoreLabel: 'Build the made-up capability once',
  hubConnectorLabel: 'Then ask made-up questions',
  hubFlavoursLabel: 'Made-up flavours',
  policyLoopHeading: 'From made-up intent to made-up outcomes',
  conceptVideoLinkText: 'Watch the made-up video',
  conceptVideoTitle: 'A made-up concept video',
  conceptVideoLabel: 'A made-up concept video, with captions',
  conceptVideoCaption: 'A made-up video, one second long.',
  conceptVideoBackText: 'Back to {{areaName}}',
  conceptVideoCaptionsTrackLabel: 'Made-up English',
  nestedAlternativesLabel: 'Two made-up ways to answer {{experimentNumber}}',
  nestedAlternativeTitle: '{{exampleId}} · {{exampleTitle}}',
  nestedAlternativeLimit: 'Made-up limit: {{limit}}',
  themeGroupsLabel: '{{areaName}} groups',
  themeGroupCount: '{{ideaCount}} made-up ideas',
  newIdeaLabel: 'NEW',
  comingSoonText: 'Coming made-up soon',
  wildCardStamp: 'Made-up inspiration only'
}

describe('the area templates', () => {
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
  })

  async function open(content) {
    backend.get.mockResolvedValue({ statusCode: 200, payload: content })
    const response = await server.inject({
      url: `/area/${content.page.key}`,
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  const texts = ($, selector) =>
    $(selector)
      .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()

  describe('sequencing', () => {
    const sequence = (experiments) =>
      open(madeUpAreaView('made-up-sequence', { text, experiments }))

    test('shows three tiers joined by connectors, the foundation emphasised', async () => {
      const $ = await sequence([
        experiment(1, 'made-up-sequence', 'core'),
        experiment(2, 'made-up-sequence', 'next-phase'),
        experiment(3, 'made-up-sequence', 'unlocked'),
        experiment(4, 'made-up-sequence', 'unlocked')
      ])

      expect(texts($, '.sequence-rail span')).toEqual(['01', '02', '03'])
      expect(texts($, '.sequence-rail b')).toEqual([
        'The made-up foundation',
        'Then made-up extension',
        'Then these made-up ones'
      ])
      expect(texts($, '.sequence-connector > span')).toEqual([
        'then made-up relationships',
        'and these made-up things'
      ])
      expect($('.sequence-relationship.is-branch')).toHaveLength(1)
      expect(
        $('.sequence-tier').first().find('.curated-node.is-emphasis')
      ).toHaveLength(1)
      expect($('.sequence-branches .curated-node')).toHaveLength(2)
      expect($('.sequence-connector svg').attr('aria-hidden')).toBe('true')
    })

    test('words the last tier for one card, with a straight connector', async () => {
      const $ = await sequence([
        experiment(1, 'made-up-sequence', 'core'),
        experiment(3, 'made-up-sequence', 'unlocked')
      ])

      expect(texts($, '.sequence-rail b').at(-1)).toBe('Then this made-up one')
      expect(texts($, '.sequence-connector > span').at(-1)).toBe(
        'and this made-up thing'
      )
      expect($('.sequence-relationship.is-branch')).toHaveLength(0)
      expect($('.sequence-branches')).toHaveLength(0)
    })

    test('shows each card with its drawing, number, words and link', async () => {
      const $ = await sequence([experiment(1, 'made-up-sequence', 'core')])
      const card = $('.curated-node')

      expect(card.attr('href')).toBe('/experiment/made-up-experiment-1')
      expect(card.find('.curated-node-visual img').attr('src')).toBe(
        '/media/drawing-1.svg'
      )
      expect(card.find('.curated-node-visual img').attr('alt')).toBe('')
      expect(texts($, '.curated-node > :not(.curated-node-visual)')).toEqual([
        '01',
        'Made-up experiment 1',
        'Made-up note 1.',
        'Open the made-up experiment ↗'
      ])
    })
  })

  describe('hub', () => {
    function hubArea(experiments) {
      const content = madeUpAreaView('made-up-sequence', { text, experiments })
      content.page.data = {
        ...content.page.data,
        template: 'hub',
        alsoShows: [7]
      }
      return content
    }

    test('branches from the capability to each flavour, an arrow at each', async () => {
      const $ = await open(
        hubArea([
          experiment(1, 'made-up-sequence', 'core'),
          experiment(2, 'made-up-sequence', 'flavour'),
          experiment(7, 'made-up-themes', 'basic')
        ])
      )

      expect(texts($, '.map-label')).toEqual([
        'Build the made-up capability once',
        'Made-up flavours'
      ])
      expect($('.hub-map-core .curated-node.is-emphasis')).toHaveLength(1)
      expect($('.hub-connector > span').text()).toBe(
        'Then ask made-up questions'
      )
      expect($('.hub-connector path.hub-connector-line').attr('d')).toBe(
        'M0 50H45 M45 25V75 M45 25H100 M45 75H100'
      )
      expect(
        $('.hub-arrow.is-branch')
          .map((_i, el) => $(el).attr('class'))
          .get()
      ).toEqual([
        'hub-arrow is-branch branch-1-of-2',
        'hub-arrow is-branch branch-2-of-2'
      ])
      expect($('.hub-arrow.is-stack')).toHaveLength(1)
      expect($('[style]')).toHaveLength(0)
    })

    test('a card from another area keeps its colour and says where it lives', async () => {
      const $ = await open(
        hubArea([
          experiment(1, 'made-up-sequence', 'core'),
          experiment(7, 'made-up-themes', 'basic')
        ])
      )
      const shared = $('.hub-map-flavours .curated-node').first()

      expect(shared.attr('class')).toBe(
        'curated-node is-shared colour-wash-yellow'
      )
      expect(shared.find('.curated-node-home').text()).toBe(
        'Made up in Made-up themes'
      )
    })
  })

  describe('stages', () => {
    function stagesArea({ video } = {}) {
      const lead = experiment(1, 'made-up-sequence', 'stage')
      lead.data.examples = [
        {
          id: 21,
          title: 'A made-up way',
          line: 'Made up.',
          reachFor: 'Made-up reach.',
          limit: 'Made-up limit.',
          illustration: 'media/illustrations/made-up-way.svg'
        }
      ]
      lead.media['media/illustrations/made-up-way.svg'] = '/media/way-key.svg'
      const content = madeUpAreaView('made-up-sequence', {
        text,
        experiments: [lead, experiment(2, 'made-up-sequence', 'stage')]
      })
      content.page.data = {
        ...content.page.data,
        template: 'stages',
        loop: [
          { mode: 'ASK', question: 'A made-up question?', idea: 1 },
          { mode: 'TRY', question: 'Another made-up question?', idea: 2 }
        ]
      }
      if (video) {
        const areaPage = content.items['page/area-page']
        areaPage.data.media = {
          conceptVideo: 'media/made-up.mp4',
          conceptVideoPoster: 'media/made-up.jpg',
          conceptVideoCaptions: 'media/made-up.vtt'
        }
        areaPage.media = {
          'media/made-up.mp4': '/media/video-key.mp4',
          'media/made-up.jpg': '/media/poster-key.jpg',
          'media/made-up.vtt': '/media/captions-key.vtt'
        }
      }
      return content
    }

    test('introduces the loop with the standfirst’s second paragraph and a link to the video itself', async () => {
      const $ = await open(stagesArea({ video: true }))

      expect($('.policy-loop-intro h2').text()).toBe(
        'From made-up intent to made-up outcomes'
      )
      expect(texts($, '.policy-loop-intro p')).toEqual([
        'And a second paragraph. Watch the made-up video →'
      ])
      expect($('.concept-video-link').attr('href')).toBe('/media/video-key.mp4')
      expect($('.concept-video-link').attr('data-module')).toBe('concept-video')
    })

    test('holds the video’s takeover, outside the paragraph, ready for the script', async () => {
      const $ = await open(stagesArea({ video: true }))
      const dialog = $('.policy-loop-map > dialog#concept-video')

      expect($('.concept-video-link').attr('data-dialog')).toBe('concept-video')
      expect(dialog.attr('class')).toBe('video-takeover')
      expect(texts($, '.video-takeover-back')).toEqual([
        '← Back to Made-up sequence'
      ])
      expect($('#concept-video-title').text()).toBe('A made-up concept video')
      expect(dialog.find('video source').attr('src')).toBe(
        '/media/video-key.mp4'
      )
      expect(dialog.find('video').attr('poster')).toBe('/media/poster-key.jpg')
      expect(dialog.find('track').attr('src')).toBe('/media/captions-key.vtt')
      expect(dialog.find('figcaption').text()).toBe(
        'A made-up video, one second long.'
      )
    })

    test('has no video link when the content has no video', async () => {
      const $ = await open(stagesArea())

      expect(texts($, '.policy-loop-intro p')).toEqual([
        'And a second paragraph.'
      ])
      expect($('.concept-video-link')).toHaveLength(0)
      expect($('dialog')).toHaveLength(0)
    })

    test('shows each stage with its question, and the ways to answer one', async () => {
      const $ = await open(stagesArea())

      expect(texts($, '.stage-card .stage-number')).toEqual(['01', '02'])
      expect(texts($, '.policy-loop-question mark')).toEqual([
        'A made-up question?',
        'Another made-up question?'
      ])
      expect($('.stage-card-main').first().attr('href')).toBe(
        '/experiment/made-up-experiment-1'
      )
      expect(texts($, '.nested-alternatives .map-label')).toEqual([
        'Two made-up ways to answer 01'
      ])
      expect(texts($, '.nested-alternative div')).toEqual([
        '21 · A made-up wayMade up.Made-up reach.Made-up limit: Made-up limit.'
      ])
      expect($('.nested-alternative-visual img').attr('src')).toBe(
        '/media/way-key.svg'
      )
    })
  })

  describe('themes', () => {
    const themesArea = (data = {}) => {
      const content = madeUpAreaView('made-up-themes', {
        text,
        experiments: [experiment(3, 'made-up-themes', 'basic')]
      })
      content.page.data = { ...content.page.data, ...data }
      return content
    }

    test('lists the groups, and numbers each with a count of its ideas', async () => {
      const $ = await open(themesArea())

      expect($('.themes-jump').attr('aria-label')).toBe('Made-up themes groups')
      expect($('.themes-jump a').attr('href')).toBe('#group-1')
      expect(texts($, '.themes-jump a span')).toEqual(['01', 'A made-up group'])
      const group = $('section.basics-group#group-1')
      expect(group.attr('aria-labelledby')).toBe('group-title-1')
      expect(group.attr('tabindex')).toBe('-1')
      expect(texts($, '.basics-group header > span')).toEqual(['01'])
      expect(texts($, '.basics-group header b')).toEqual(['2 made-up ideas'])
    })

    test('links an entry with a page, and marks one with no idea number as new', async () => {
      const $ = await open(themesArea())
      const [linked, soon] = $('.basics-list article').toArray()

      expect($(linked).find('a.basics-card').attr('href')).toBe(
        '/experiment/made-up-experiment-3'
      )
      expect(texts($, $(linked).find('.basics-card > span'))).toEqual(['03'])
      expect(texts($, $(linked).find('.basics-card-action'))).toEqual([
        'Open the made-up experiment ↗'
      ])
      expect($(soon).find('div.basics-card')).toHaveLength(1)
      expect(texts($, $(soon).find('.basics-card > span'))).toEqual(['NEW'])
      expect(
        texts($, $(soon).find('.basics-card-action.basics-card-action-soon'))
      ).toEqual(['Coming made-up soon'])
    })

    test('shows an entry’s status stamp', async () => {
      const content = themesArea()
      content.page.data.groups[0].entries[1].status = {
        label: 'Made up',
        note: 'A made-up status.'
      }
      const $ = await open(content)

      expect(texts($, '.status-stamp')).toEqual(['Made upA made-up status.'])
      expect(texts($, '.status-stamp-tip')).toEqual(['A made-up status.'])
    })

    test('leaves out the numbers and the list when the groups are unnumbered', async () => {
      const $ = await open(themesArea({ groupsUnnumbered: true }))

      expect($('.themes-jump')).toHaveLength(0)
      expect($('.basics-group').attr('class')).toBe(
        'basics-group is-unnumbered'
      )
      expect($('.basics-group header > span')).toHaveLength(0)
    })
  })

  describe('wild', () => {
    test('shows a card for each experiment, named by its title alone', async () => {
      const content = madeUpAreaView('made-up-sequence', {
        text,
        experiments: [
          experiment(4, 'made-up-sequence', 'wildcard'),
          experiment(5, 'made-up-sequence', 'wildcard')
        ]
      })
      content.page.data = { ...content.page.data, template: 'wild' }
      const $ = await open(content)
      const link = $('.wild-card-link').first()

      expect($('.wild-card')).toHaveLength(2)
      expect(link.attr('href')).toBe('/experiment/made-up-experiment-4')
      // Named by its content, which holds its title
      expect(link.attr('aria-labelledby')).toBeUndefined()
      expect(link.attr('aria-label')).toBeUndefined()
      expect(link.find('h2').text()).toBe('Made-up experiment 4')
      expect(texts($, '.wild-stamp')).toEqual([
        'Made-up inspiration only',
        'Made-up inspiration only'
      ])
      expect(texts($, '.wild-card-number')).toEqual(['04', '05'])
    })
  })
})
