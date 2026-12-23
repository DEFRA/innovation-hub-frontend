import { accessibilityController } from './controller.js'

/** The accessibility statement, at /accessibility. */
export const accessibility = {
  plugin: {
    name: 'accessibility',
    register(server) {
      server.route({
        method: 'GET',
        path: '/accessibility',
        ...accessibilityController
      })
    }
  }
}
