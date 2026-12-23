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
  hubFlavoursLabel: 'Made-up flavours'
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
})
