import { createServer } from '#/server/server.js'
import { experimentController } from './controller.js'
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

beforeEach(() => {
  getBackendClient.mockReturnValue(backend)
  backend.get.mockReset()
})

describe('#experimentController', () => {
  test('reads the experiment, its page’s copy and the shared parts in one call, and shows its view', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpExperimentView(madeUpFullExperiment(4, 'made-up-sequence'))
    })
    const h = { view: vi.fn() }

    await experimentController.handler(
      {
        params: { slug: 'made-up-experiment-4' },
        auth: { artifacts: { accessToken: 'made-up-access-token' } }
      },
      h
    )

    const [url] = backend.get.mock.calls[0]
    const query = new URL(url, 'http://backend').searchParams
    expect(query.get('path')).toBe('/experiment/made-up-experiment-4')
    expect(query.getAll('item')).toEqual([
      'page/layout',
      'pack/pack',
      'page/experiment-page',
      'page/diagram-assembly-line',
      'page/diagram-delivery-passport',
      'page/diagram-evidence-stack',
      'page/diagram-inquiry-stack',
      'page/diagram-know-before-team',
      'page/diagram-know-before-you-build',
      'page/diagram-living-land-shift',
      'page/diagram-prevent-reconcile',
      'page/diagram-prevent-reconcile-shift',
      'page/diagram-proactive-funding'
    ])
    expect(query.getAll('kind')).toEqual([
      'area',
      'experiment',
      'makeOrBreak',
      'priorityOutcomeMap',
      'priorityOutcome',
      'originalExperiment'
    ])
    expect(h.view).toHaveBeenCalledWith(
      'experiment/index',
      expect.objectContaining({ current: 'made-up-sequence' })
    )
  })
})

describe('the experiment route', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  const open = (url, auth = signedIn()) => server.inject({ url, auth })

  test('answers an experiment the content does not have with not found', async () => {
    backend.get.mockResolvedValue({ statusCode: 404, payload: null })

    expect((await open('/experiment/not-an-experiment')).statusCode).toBe(404)
  })

  test('sends an old or merged experiment address on to its current one', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: {
        version: { id: 'v1' },
        redirectTo: '/experiment/made-up-experiment-4'
      }
    })

    const response = await open('/experiment/a-merged-experiment')

    expect(response.statusCode).toBe(301)
    expect(response.headers.location).toBe('/experiment/made-up-experiment-4')
  })

  test('needs sign-in', async () => {
    const response = await server.inject({ url: '/experiment/made-up' })

    expect(response.statusCode).toBe(302)
    expect(backend.get).not.toHaveBeenCalled()
  })
})
