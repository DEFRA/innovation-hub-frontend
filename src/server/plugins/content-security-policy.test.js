import { createServer } from '#/server/server.js'
import { signedIn } from '#/test-helpers/auth.js'

// The home page reads its content from the backend; every other address is not one it has
vi.mock('#/server/common/helpers/backend-client.js', async () => {
  const { madeUpHomeView } = await import('#/test-helpers/content-view.js')
  return {
    getBackendClient: () => ({
      get: async (url) =>
        url.startsWith('/content/view?path=%2F&')
          ? { statusCode: 200, payload: madeUpHomeView() }
          : { statusCode: 404, payload: null }
    })
  }
})

describe('#contentSecurityPolicy', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test.each([
    ['a page', '/', 200, signedIn()],
    ['the sign-in redirect', '/', 302],
    ['an unknown page', '/not-a-page.html', 404, signedIn()]
  ])('sets the strict policy on %s', async (_name, url, statusCode, auth) => {
    const response = await server.inject({ method: 'GET', url, auth })
    const policy = response.headers['content-security-policy']

    expect(response.statusCode).toBe(statusCode)
    expect(policy.split(';').sort()).toEqual([
      "base-uri 'self'",
      "connect-src 'self'",
      "default-src 'self'",
      "font-src 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "img-src 'self'",
      "object-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      "worker-src 'self'"
    ])
  })

  test('allows no inline code, nonces or other origins', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/',
      auth: signedIn()
    })
    const policy = response.headers['content-security-policy']

    expect(policy).not.toMatch(/unsafe-|nonce-|sha256-|https?:|data:/)
  })
})
