import { Readable } from 'node:stream'
import { GetObjectCommand } from '@aws-sdk/client-s3'

import { createServer } from '#/server/server.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { getMediaStore } from '#/server/common/helpers/media-store.js'
import { signedIn } from '#/test-helpers/auth.js'

const store = { send: vi.fn() }

vi.mock('#/server/common/helpers/media-store.js', () => ({
  getMediaStore: vi.fn()
}))

// A made-up file, as S3 returns it
function s3Object(bytes, fields = {}) {
  return {
    Body: Readable.from([Buffer.from(bytes)], { objectMode: false }),
    ContentType: 'image/jpeg',
    ContentLength: bytes.length,
    ETag: '"made-up-etag"',
    LastModified: new Date('2026-01-02T12:00:00Z'),
    ...fields
  }
}

function s3Error(name, httpStatusCode) {
  return Object.assign(new Error(name), {
    name,
    $metadata: { httpStatusCode }
  })
}

describe('#mediaController', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(() => {
    store.send.mockReset()
    getMediaStore.mockReturnValue(store)
  })

  const get = (url, { headers, auth = signedIn() } = {}) =>
    server.inject({ url, headers, auth })

  test('answers 401 with no body, and does not read the store, without a session', async () => {
    const response = await server.inject('/media/fixtures/sample.jpg')

    expect(response.statusCode).toBe(statusCodes.unauthorized)
    expect(response.payload).toBe('')
    expect(response.headers.location).toBeUndefined()
    expect(store.send).not.toHaveBeenCalled()
  })

  test('streams the file from the media bucket by its key', async () => {
    store.send.mockResolvedValue(s3Object('made-up bytes'))

    const response = await get('/media/fixtures/sample.jpg')
    const command = store.send.mock.calls[0][0]

    expect(command).toBeInstanceOf(GetObjectCommand)
    expect(command.input).toMatchObject({
      Bucket: 'innovation-hub-media',
      Key: 'fixtures/sample.jpg'
    })
    expect(response.statusCode).toBe(statusCodes.ok)
    expect(response.payload).toBe('made-up bytes')
    expect(response.headers).toMatchObject({
      'content-type': 'image/jpeg',
      'accept-ranges': 'bytes',
      etag: '"made-up-etag"',
      'last-modified': 'Fri, 02 Jan 2026 12:00:00 GMT'
    })
  })

  test('passes a range to S3 and answers 206 with the part', async () => {
    store.send.mockResolvedValue(
      s3Object('made', { ContentRange: 'bytes 0-3/13', ContentLength: 4 })
    )

    const response = await get('/media/fixtures/sample.jpg', {
      headers: { range: 'bytes=0-3' }
    })

    expect(store.send.mock.calls[0][0].input.Range).toBe('bytes=0-3')
    expect(response.statusCode).toBe(206)
    expect(response.headers['content-range']).toBe('bytes 0-3/13')
    expect(response.payload).toBe('made')
  })

  test('answers 304 when the file is unchanged', async () => {
    store.send.mockRejectedValue(s3Error('NotModified', 304))

    const response = await get('/media/fixtures/sample.jpg', {
      headers: { 'if-none-match': '"made-up-etag"' }
    })

    expect(store.send.mock.calls[0][0].input.IfNoneMatch).toBe('"made-up-etag"')
    expect(response.statusCode).toBe(304)
  })

  test.each([
    ['a missing file', s3Error('NoSuchKey', 404), statusCodes.notFound],
    ['a range past the end', s3Error('InvalidRange', 416), 416],
    ['any other store failure', s3Error('InternalError', 500), 502]
  ])('answers %s with %s', async (_name, error, statusCode) => {
    store.send.mockRejectedValue(error)

    const response = await get('/media/fixtures/sample.jpg')

    expect(response.statusCode).toBe(statusCode)
  })

  test('keeps the response out of shared caches', async () => {
    store.send.mockResolvedValue(s3Object('made-up bytes'))

    const response = await get('/media/fixtures/sample.jpg')

    expect(response.headers['cache-control']).toBe('no-cache')
  })
})
