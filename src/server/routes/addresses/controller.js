import Boom from '@hapi/boom'

import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { isSafeRedirect } from '#/server/common/helpers/is-safe-redirect.js'

// A page address as the content model writes it: lower-case letters, digits and hyphens
const pagePath = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/
const maxPathLength = 200

/**
 * Any address no other route answers. The backend says what it means in the active content
 * version: an old address of today's site is sent on to its current address with a 301; anything
 * else is not found. A current address of a page is answered by that page's own route, so one
 * that reaches here is not found too.
 */
export const addressesController = {
  async handler(request, h) {
    const path = `/${request.params.path ?? ''}`

    if (path.length > maxPathLength || !pagePath.test(path)) {
      return Boom.notFound()
    }

    const { statusCode, payload } = await getBackendClient().get(
      `/content/paths${path}`,
      { userToken: request.auth.artifacts.accessToken }
    )

    if (statusCode === 404) {
      return Boom.notFound()
    }

    if (statusCode !== 200) {
      throw Boom.badGateway(
        `The backend did not say what the address is: ${statusCode}`
      )
    }

    if (payload.redirectTo === undefined) {
      return Boom.notFound()
    }

    if (!isSafeRedirect(payload.redirectTo)) {
      throw Boom.badGateway('The backend gave an old address an unsafe target')
    }

    return h.redirect(payload.redirectTo).permanent()
  }
}
