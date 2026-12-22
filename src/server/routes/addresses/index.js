import { addressesController } from './controller.js'

/**
 * The catch-all for addresses no other route answers, such as today's site's old addresses.
 * hapi matches the most specific route first, so every other route wins over it.
 */
export const addresses = {
  plugin: {
    name: 'addresses',
    register(server) {
      server.route({
        method: 'GET',
        path: '/{path*}',
        ...addressesController
      })
    }
  }
}
