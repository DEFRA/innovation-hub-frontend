import { S3Client } from '@aws-sdk/client-s3'

import { config } from '#/config/config.js'

/**
 * The S3 client the media is read through. In CDP it uses the service's own AWS role, which has
 * read-only access to the bucket. Locally it reads the S3 emulator, which accepts any
 * credentials, so made-up ones are given.
 */
export function createMediaStore({ cdpEnvironment, region, localEndpoint }) {
  if (cdpEnvironment === 'local') {
    return new S3Client({
      region,
      endpoint: localEndpoint,
      forcePathStyle: true,
      credentials: { accessKeyId: 'local', secretAccessKey: 'local' }
    })
  }

  return new S3Client({ region })
}

let mediaStore

/**
 * The service's media store client, set up from config on first use.
 */
export function getMediaStore() {
  mediaStore ??= createMediaStore({
    cdpEnvironment: config.get('cdpEnvironment'),
    region: config.get('media.region'),
    localEndpoint: config.get('media.localEndpoint')
  })

  return mediaStore
}
