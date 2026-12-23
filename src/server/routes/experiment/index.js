import { experimentController } from './controller.js'

/** An experiment's page, at /experiment/{slug}. */
export const experiment = {
  plugin: {
    name: 'experiment',
    register(server) {
      server.route({
        method: 'GET',
        path: '/experiment/{slug}',
        ...experimentController
      })
    }
  }
}
