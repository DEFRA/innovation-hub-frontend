import { challengesController } from './controller.js'

/** The challenges page, at /challenges. */
export const challenges = {
  plugin: {
    name: 'challenges',
    register(server) {
      server.route({
        method: 'GET',
        path: '/challenges',
        ...challengesController
      })
    }
  }
}
