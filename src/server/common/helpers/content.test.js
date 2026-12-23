import { contentPage, readContent } from './content.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// A signed-in reader's request, as hapi gives it
const request = { auth: { artifacts: { accessToken: 'made-up-access-token' } } }

// A made-up answer from the backend
const version = {
  id: 'made-up-version',
  contentDate: '2026-01-02T12:00:00.000Z'
}
const page = { kind: 'page', key: 'home', path: '/', data: {}, media: {} }
const layout = { kind: 'page', key: 'layout', data: {}, media: {} }
const view = {
  version,
  page,
  items: { 'page/layout': layout },
  kinds: { area: [] }
}

describe('#readContent', () => {
  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
  })

  test('makes one call for the address, named items and kinds, as the reader', async () => {
    backend.get.mockResolvedValue({ statusCode: 200, payload: view })

    const content = await readContent(request, {
      path: '/',
      items: ['page/layout'],
      kinds: ['area', 'experiment']
    })

    expect(backend.get).toHaveBeenCalledTimes(1)
    expect(backend.get).toHaveBeenCalledWith(
      '/content/view?path=%2F&item=page%2Flayout&kind=area&kind=experiment',
      { userToken: 'made-up-access-token' }
    )
    expect(content).toEqual(view)
  })

  test('answers an old address with where it now leads', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: { version, redirectTo: '/area/a-new-name' }
    })

    await expect(
      readContent(request, { path: '/area/an-old-name' })
    ).resolves.toEqual({ redirectTo: '/area/a-new-name' })
  })

  test('is not found when the backend does not know the address', async () => {
    backend.get.mockResolvedValue({ statusCode: 404, payload: null })

    await expect(
      readContent(request, { path: '/not-a-page' })
    ).rejects.toMatchObject({ output: { statusCode: 404 } })
  })

  test.each([
    [
      'an unsafe target for an old address',
      200,
      { version, redirectTo: '//elsewhere.example' }
    ],
    ['an error', 500, { message: 'A made-up line of copy' }],
    ['a refusal', 403, null]
  ])(
    'is a bad gateway for %s, naming no copy',
    async (_, statusCode, payload) => {
      backend.get.mockResolvedValue({ statusCode, payload })

      const error = await readContent(request, { path: '/' }).catch((e) => e)

      expect(error.output.statusCode).toBe(502)
      expect(error.message).not.toMatch(/made-up line|elsewhere/)
    }
  )

  test('is a bad gateway when the version lacks a named item, naming its key', async () => {
    backend.get.mockResolvedValue({ statusCode: 200, payload: view })

    const error = await readContent(request, {
      items: ['page/layout', 'pack/pack']
    }).catch((e) => e)

    expect(error.output.statusCode).toBe(502)
    expect(error.message).toBe(
      'The content version has no pack/pack: made-up-version'
    )
  })
})

describe('#contentPage', () => {
  const h = {
    redirect: vi.fn(() => ({ permanent: () => 'a permanent redirect' }))
  }

  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
  })

  test('renders the content', async () => {
    backend.get.mockResolvedValue({ statusCode: 200, payload: view })

    const result = await contentPage(
      request,
      h,
      { path: '/' },
      (content) => content.page.key
    )

    expect(result).toBe('home')
  })

  test('sends an old address on with a permanent redirect', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: { version, redirectTo: '/area/a-new-name' }
    })

    const result = await contentPage(
      request,
      h,
      { path: '/area/an-old-name' },
      () => 'not rendered'
    )

    expect(h.redirect).toHaveBeenCalledWith('/area/a-new-name')
    expect(result).toBe('a permanent redirect')
  })
})
