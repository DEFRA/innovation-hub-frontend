import Boom from '@hapi/boom'

import { getBackendClient } from '#/server/common/helpers/backend-client.js'

/**
 * A placeholder home page until the pack's pages are rebuilt. It reads the active content version
 * from the backend, as the person, to show the frontend, backend and sign-in working together.
 */
export const homeController = {
  async handler(request, h) {
    const { statusCode, payload } = await getBackendClient().get(
      '/content/active',
      { userToken: request.auth.artifacts.accessToken }
    )

    if (statusCode !== 200 && statusCode !== 404) {
      throw Boom.badGateway(
        `The backend did not return the active content version: ${statusCode}`
      )
    }

    return h.view('home/index', {
      pageTitle: 'Home',
      heading: 'Home',
      contentVersion: statusCode === 200 ? payload : null
    })
  }
}
