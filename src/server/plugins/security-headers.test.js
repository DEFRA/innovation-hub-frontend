import Hapi from '@hapi/hapi'

import { securityHeaders } from './security-headers.js'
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

describe('#securityHeaders', () => {
  let server

  beforeAll(async () => {
    server = Hapi.server()
    await server.register(securityHeaders)
    server.route([
      { method: 'GET', path: '/ok', handler: () => ({ message: 'success' }) },
      {
        method: 'GET',
        path: '/empty',
        handler: (_request, h) => h.response().code(204)
      },
      {
        method: 'GET',
        path: '/broken',
        handler: () => {
          throw new Error('Something went wrong')
        }
      }
    ])
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test.each([
    ['a successful response', '/ok', 200],
    ['an empty response', '/empty', 204],
    ['an unhandled error', '/broken', 500],
    ['an unknown path', '/not-a-route', 404]
  ])('adds noindex to %s', async (_name, url, statusCode) => {
    const response = await server.inject({ method: 'GET', url })

    expect(response.statusCode).toBe(statusCode)
    expect(response.headers['x-robots-tag']).toBe('noindex, nofollow')
  })
})

describe('#securityHeaders in the service', () => {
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
    ['the error page', '/not-a-page.html', 404, signedIn()],
    ['the health check', '/health', 200]
  ])('adds noindex to %s', async (_name, url, statusCode, auth) => {
    const response = await server.inject({ method: 'GET', url, auth })

    expect(response.statusCode).toBe(statusCode)
    expect(response.headers['x-robots-tag']).toBe('noindex, nofollow')
  })
})
