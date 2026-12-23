import { styleguideController } from './controller.js'

/** The style guide, at /styleguide. */
export const styleguide = {
  plugin: {
    name: 'styleguide',
    register(server) {
      server.route({
        method: 'GET',
        path: '/styleguide',
        ...styleguideController
      })
    }
  }
}
