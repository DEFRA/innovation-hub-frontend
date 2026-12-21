import Boom from '@hapi/boom'
import { GetObjectCommand } from '@aws-sdk/client-s3'

import { config } from '#/config/config.js'
import { getMediaStore } from '#/server/common/helpers/media-store.js'

// Headers from S3 passed on to the browser, so it can cache, resume and seek
const passedOn = [
  ['ContentType', 'content-type'],
  ['ContentLength', 'content-length'],
  ['ContentRange', 'content-range'],
  ['ETag', 'etag'],
  ['LastModified', 'last-modified']
]

/**
 * Streams an image or video from the media bucket to a signed-in person. Range and
 * If-None-Match are passed to S3, so video can be seeked, downloads resumed, and an unchanged
 * file is not sent again. Without a session the answer is 401 with no body: media is loaded by
 * the page, not visited.
 */
export const mediaController = {
  options: {
    plugins: { auth: { redirect: false } },
    cache: { privacy: 'private' }
  },
  async handler(request, h) {
    const { range, 'if-none-match': ifNoneMatch } = request.headers
    let object

    try {
      object = await getMediaStore().send(
        new GetObjectCommand({
          Bucket: config.get('media.bucket'),
          Key: request.params.key,
          Range: range,
          IfNoneMatch: ifNoneMatch
        })
      )
    } catch (error) {
      const status = error.$metadata?.httpStatusCode

      if (error.name === 'NoSuchKey' || status === 404) {
        return Boom.notFound()
      }

      if (status === 304) {
        return h.response().code(304)
      }

      if (status === 416) {
        return Boom.rangeNotSatisfiable()
      }

      throw Boom.badGateway('The media store did not return the file', error)
    }

    const response = h
      .response(object.Body)
      .code(object.ContentRange ? 206 : 200)
      .header('accept-ranges', 'bytes')

    for (const [field, header] of passedOn) {
      const value = object[field]

      if (value !== undefined) {
        response.header(
          header,
          value instanceof Date ? value.toUTCString() : String(value)
        )
      }
    }

    return response
  }
}
