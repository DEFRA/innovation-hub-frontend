import { createMediaStore } from './media-store.js'

describe('#createMediaStore', () => {
  test('locally, reads the S3 emulator by path, with made-up credentials', async () => {
    const store = createMediaStore({
      cdpEnvironment: 'local',
      region: 'eu-west-2',
      localEndpoint: 'http://localhost:4566'
    })
    const endpoint = await store.config.endpoint()

    expect(`${endpoint.protocol}//${endpoint.hostname}:${endpoint.port}`).toBe(
      'http://localhost:4566'
    )
    expect(store.config.forcePathStyle).toBe(true)
    expect(await store.config.credentials()).toMatchObject({
      accessKeyId: 'local'
    })
  })

  test("in CDP, uses AWS's own endpoint and the service's role", async () => {
    const store = createMediaStore({
      cdpEnvironment: 'dev',
      region: 'eu-west-2',
      localEndpoint: 'http://localhost:4566'
    })

    expect(store.config.endpoint).toBeUndefined()
    expect(await store.config.region()).toBe('eu-west-2')
  })
})
