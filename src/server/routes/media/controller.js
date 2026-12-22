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

// A media file's name, as the backend gives it: the SHA-256 of its contents and its extension.
// Only these are served, from under media/ in the bucket, so nothing else there, such as an
// uploaded content package under imports/, can be read.
const mediaName = /^[0-9a-f]{64}\.[a-z0-9]{1,10}$/

/**
 * A media file opened on its own can run nothing: no sources but inline styles, which SVG needs,
 * and the sandbox stops script whatever the file holds.
 */
export const mediaContentSecurityPolicy =
  "default-src 'none'; style-src 'unsafe-inline'; sandbox"

// Blankie, which sets the site's policy, only does so for HTML, so this route sets its own on
// every answer, errors included.
function addMediaPolicy(request, h) {
  const { response } = request
  const headers = response.isBoom ? response.output.headers : response.headers
  headers['content-security-policy'] = mediaContentSecurityPolicy
  return h.continue
}

/**
 * Streams a media file from the media bucket to a signed-in person. Range and If-None-Match are
 * passed to S3, so video can be seeked, downloads resumed, and an unchanged file is not sent
 * again. HTML files are sent as downloads, never shown. Without a session the answer is 401 with
 * no body: media is loaded by the page, not visited.
 */
export const mediaController = {
  options: {
    plugins: {
      auth: { redirect: false },
      blankie: false
    },
    ext: { onPreResponse: { method: addMediaPolicy } },
    cache: { privacy: 'private' }
  },
  async handler(request, h) {
    const { name } = request.params
    if (!mediaName.test(name)) {
      return Boom.notFound()
    }

    const { range, 'if-none-match': ifNoneMatch } = request.headers
    let object

    try {
      object = await getMediaStore().send(
        new GetObjectCommand({
          Bucket: config.get('media.bucket'),
          Key: `media/${name}`,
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

    if (
      object.ContentType?.split(';')[0].trim().toLowerCase() === 'text/html'
    ) {
      response.header('content-disposition', 'attachment')
    }

    return response
  }
}
