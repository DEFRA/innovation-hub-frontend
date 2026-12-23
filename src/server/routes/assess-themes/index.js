import { themesController } from './controller.js'

/** The ideas by theme, at /assess/themes (spec 003, FR-007). */
export const assessThemes = {
  plugin: {
    name: 'assess-themes',
    register(server) {
      server.route({
        method: 'GET',
        path: '/assess/themes',
        ...themesController
      })
    }
  }
}
