import { createServer } from '#/server/server.js'
import { areaController } from './controller.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import { madeUpAreaView } from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

beforeEach(() => {
  getBackendClient.mockReturnValue(backend)
  backend.get.mockReset()
})

describe('#areaController', () => {
  const request = {
    params: { id: 'made-up-themes' },
    auth: { artifacts: { accessToken: 'made-up-access-token' } }
  }

  test('reads the area, its page’s copy and the shared parts in one call, and shows its template’s view', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpAreaView('made-up-themes')
    })
    const h = { view: vi.fn() }

    await areaController.handler(request, h)

    const [url] = backend.get.mock.calls[0]
    const query = new URL(url, 'http://backend').searchParams
    expect(query.get('path')).toBe('/area/made-up-themes')
    expect(query.getAll('item')).toEqual([
      'page/layout',
      'pack/pack',
      'page/area-page'
    ])
    expect(query.getAll('kind')).toEqual(['area', 'experiment'])
    expect(h.view).toHaveBeenCalledWith(
      'area/themes',
      expect.objectContaining({ current: 'made-up-themes' })
    )
  })
})

describe('the area route', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  const open = (url) => server.inject({ url, auth: signedIn() })

  test('answers an area the content does not have with not found', async () => {
    backend.get.mockResolvedValue({ statusCode: 404, payload: null })

    expect((await open('/area/not-an-area')).statusCode).toBe(404)
  })

  test('sends an old area address on to its current one', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: { version: { id: 'v1' }, redirectTo: '/area/made-up-themes' }
    })

    const response = await open('/area/an-old-name')

    expect(response.statusCode).toBe(301)
    expect(response.headers.location).toBe('/area/made-up-themes')
  })

  test('needs sign-in', async () => {
    const response = await server.inject({ url: '/area/made-up-themes' })

    expect(response.statusCode).toBe(302)
    expect(backend.get).not.toHaveBeenCalled()
  })
})
