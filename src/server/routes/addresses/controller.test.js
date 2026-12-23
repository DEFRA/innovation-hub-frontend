import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// What the backend says about made-up addresses in the active version
const answers = {
  '/content/paths/made-up-page/an-old-name': {
    statusCode: 200,
    payload: { redirectTo: '/made-up-page/a-new-name' }
  },
  '/content/paths/made-up-page/a-new-name': {
    statusCode: 200,
    payload: { kind: 'page', key: 'a-new-name', data: {}, media: {} }
  }
}

describe('#addressesController', () => {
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
    backend.get.mockImplementation(
      async (path) => answers[path] ?? { statusCode: 404, payload: null }
    )
  })

  const open = (url, auth = signedIn()) => server.inject({ url, auth })
  // What the backend was asked about addresses: the not-found page also reads its copy
  const pathsAsked = () =>
    backend.get.mock.calls
      .map(([path]) => path)
      .filter((path) => path.startsWith('/content/paths'))

  test('sends an old address on to its current address with a 301', async () => {
    const response = await open('/made-up-page/an-old-name')

    expect(response.statusCode).toBe(301)
    expect(response.headers.location).toBe('/made-up-page/a-new-name')
    expect(backend.get).toHaveBeenCalledExactlyOnceWith(
      '/content/paths/made-up-page/an-old-name',
      { userToken: 'made-up-access-token' }
    )
  })

  test.each([
    ['an unknown address', '/made-up-page/never-was'],
    ['a current address, whose page comes later', '/made-up-page/a-new-name']
  ])('answers %s with the not-found page', async (_case, url) => {
    const response = await open(url)
    const $ = load(response.result)

    expect(response.statusCode).toBe(404)
    expect($('title').text()).toMatch(/^Page not found/)
    expect(pathsAsked()).toEqual([`/content/paths${url}`])
  })

  test.each([
    ['capitals', '/Made-Up-Page/An-Old-Name'],
    ['a file name', '/wp-login.php'],
    ['an encoded character', '/made-up-page/an%20old%20name'],
    ['a very long address', `/${'a'.repeat(250)}`]
  ])(
    'answers an address with %s as not found, without asking the backend',
    async (_case, url) => {
      const response = await open(url)

      expect(response.statusCode).toBe(404)
      expect(pathsAsked()).toEqual([])
    }
  )

  test('answers 502 when the backend fails', async () => {
    backend.get.mockResolvedValue({ statusCode: 500, payload: null })

    expect((await open('/made-up-page/an-old-name')).statusCode).toBe(502)
  })

  test('answers 502 rather than send a person off the site', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: { redirectTo: '//elsewhere.example' }
    })

    const response = await open('/made-up-page/an-old-name')

    expect(response.statusCode).toBe(502)
    expect(response.headers.location).toBeUndefined()
  })

  test('sends a signed-out person to sign-in first, returning to the old address', async () => {
    const response = await server.inject({ url: '/made-up-page/an-old-name' })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe(
      '/auth/sign-in?redirect=%2Fmade-up-page%2Fan-old-name'
    )
    expect(backend.get).not.toHaveBeenCalled()
  })

  describe('every other route wins', () => {
    test.each(['/health', '/robots.txt', '/privacy', '/cookies'])(
      'the open page %s',
      async (url) => {
        const response = await server.inject({ url })

        expect(response.statusCode).toBe(200)
        expect(backend.get).not.toHaveBeenCalled()
      }
    )

    test('the media route', async () => {
      const response = await open('/media/not-a-media-name')

      expect(response.statusCode).toBe(404)
      expect(pathsAsked()).toEqual([])
    })

    test('the static files', async () => {
      const response = await server.inject({ url: '/favicon.ico' })

      expect(response.statusCode).toBe(204)
      expect(backend.get).not.toHaveBeenCalled()
    })

    test('the home page', async () => {
      backend.get.mockResolvedValue({ statusCode: 404, payload: null })

      await open('/')

      expect(backend.get).toHaveBeenCalledWith(
        expect.stringMatching(/^\/content\/view\?path=%2F&/),
        { userToken: 'made-up-access-token' }
      )
      expect(backend.get).not.toHaveBeenCalledWith(
        expect.stringMatching(/^\/content\/paths/),
        expect.anything()
      )
    })
  })
})
