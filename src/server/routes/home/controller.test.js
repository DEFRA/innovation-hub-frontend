import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'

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
  })

  const home = () => server.inject({ url: '/', auth: signedIn() })

  test('shows the active content version, read as the person', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: {
        id: 'fixture-1',
        source: 'fixture',
        createdAt: '2026-01-02T12:00:00.000Z'
      }
    })

    const response = await home()
    const $ = load(response.result)
    const details = $('[data-testid="content-version"] dd')
      .map((_i, el) => $(el).text())
      .get()

    expect(response.statusCode).toBe(statusCodes.ok)
    expect($('title').text()).toMatch(/^Home \|/)
    expect(details).toEqual(['fixture-1', 'fixture', '2 January 2026'])
    expect($('a[href="/auth/sign-out"]').text()).toBe('Sign out')
    expect(backend.get).toHaveBeenCalledWith('/content/active', {
      userToken: 'made-up-access-token'
    })
  })

  test('says so when no content version is active', async () => {
    backend.get.mockResolvedValue({ statusCode: 404, payload: null })

    const response = await home()
    const $ = load(response.result)

    expect(response.statusCode).toBe(statusCodes.ok)
    expect($('[data-testid="content-version"]').text()).toBe(
      'No content version is active.'
    )
  })

  test('shows the error page when the backend fails', async () => {
    backend.get.mockResolvedValue({ statusCode: 503, payload: null })

    const response = await home()

    expect(response.statusCode).toBe(502)
  })
})
