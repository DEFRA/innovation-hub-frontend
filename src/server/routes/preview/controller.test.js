import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpExperimentView,
  madeUpFullExperiment
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

const cardId = '00000000-0000-4000-8000-0000000000c1'

/** A made-up card's preview, as the backend gives it: unplaced unless changes say otherwise. */
function madeUpPreview(changes = {}, { drawn = false } = {}) {
  const card = madeUpFullExperiment(1, null, {
    id: null,
    title: 'A made-up card',
    ...changes
  })
  card.key = `preview-${cardId}`
  if (!drawn) {
    card.data.example.illustration = null
    card.media = {}
  }
  return {
    ...madeUpExperimentView(card, { experiments: [card] }),
    preview: true
  }
}

describe('a card’s preview', () => {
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
    backend.get.mockReset()
  })

  const open = (url = `/preview/cards/${cardId}`, auth = signedIn()) =>
    server.inject({ url, auth })

  test('reads the card’s view with what an experiment’s page reads, as the signed-in person', async () => {
    backend.get.mockResolvedValue({ statusCode: 200, payload: madeUpPreview() })

    const response = await open()

    expect(response.statusCode).toBe(200)
    const [url, options] = backend.get.mock.calls[0]
    const [path, search] = url.split('?')
    const query = new URLSearchParams(search)
    expect(path).toBe(`/playcards/${cardId}/view`)
    expect(query.has('path')).toBe(false)
    expect(query.getAll('item')).toContain('page/experiment-page')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining(['area', 'experiment', 'makeOrBreak'])
    )
    expect(options.userToken).toEqual(expect.any(String))
  })

  test('shows the card under the preview banner, with placeholders for what review adds', async () => {
    backend.get.mockResolvedValue({ statusCode: 200, payload: madeUpPreview() })

    const response = await open()
    const $ = load(response.payload)

    expect($('[data-testid="preview-banner"]').text()).toContain(
      'Preview: not published'
    )
    expect($('[data-testid="back-to-card"]').text()).toBe('Back to the card')
    expect($('[data-testid="back-to-card"]').attr('href')).toBe(
      `http://localhost:3002/cards/${cardId}`
    )
    expect($('h1').text()).toBe('A made-up card')
    expect($('.curated-detail-mark > span')).toHaveLength(0)
    expect($('[data-testid="illustration-placeholder"]')).toHaveLength(1)
    expect($('.curated-detail-mark img')).toHaveLength(0)
    expect($('[data-testid="place-placeholder"]')).toHaveLength(1)
    expect($('.curated-detail-pager')).toHaveLength(0)
    expect($('body').attr('class') ?? '').not.toContain('colour-wash-')
  })

  test('a placed card shows its drawing and its pager, as its page will', async () => {
    const payload = madeUpPreview(
      { id: 101, area: 'made-up-sequence' },
      { drawn: true }
    )
    backend.get.mockResolvedValue({ statusCode: 200, payload })

    const $ = load((await open()).payload)

    expect($('.curated-detail-mark > span').text()).toBe('101')
    expect($('.curated-detail-mark img').attr('src')).toBe(
      '/media/drawing-1.svg'
    )
    expect($('[data-testid="illustration-placeholder"]')).toHaveLength(0)
    expect($('.curated-detail-pager')).toHaveLength(1)
  })

  test('is never stored, and stays out of search', async () => {
    backend.get.mockResolvedValue({ statusCode: 200, payload: madeUpPreview() })

    const response = await open()

    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers['x-robots-tag']).toContain('noindex')
  })

  test.each([
    ['another author’s card, which the backend does not show', 404],
    ['a card that is not there', 404],
    ['someone who neither wrote it nor edits, whom the backend refuses', 403]
  ])('answers %s with not found', async (_, statusCode) => {
    backend.get.mockResolvedValue({ statusCode, payload: null })

    expect((await open()).statusCode).toBe(404)
  })

  test('answers an address that is not a card’s with not found, without asking for a card', async () => {
    backend.get.mockResolvedValue({ statusCode: 404, payload: null })

    expect((await open('/preview/cards/not-a-card')).statusCode).toBe(404)
    expect(backend.get).not.toHaveBeenCalledWith(
      expect.stringContaining('/playcards/'),
      expect.anything()
    )
  })

  test('needs sign-in', async () => {
    const response = await server.inject({ url: `/preview/cards/${cardId}` })

    expect(response.statusCode).toBe(302)
    expect(backend.get).not.toHaveBeenCalled()
  })
})
