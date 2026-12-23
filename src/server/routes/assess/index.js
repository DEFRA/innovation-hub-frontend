import { assessController } from './controller.js'

/** The assessment of the candidates, at /assess (spec 003, FR-007). */
export const assess = {
  plugin: {
    name: 'assess',
    register(server) {
      server.route({ method: 'GET', path: '/assess', ...assessController })
    }
  }
}
