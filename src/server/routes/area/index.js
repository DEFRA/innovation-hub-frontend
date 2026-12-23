import { areaController } from './controller.js'

/** An area of the pack, at /area/{id}, laid out by its template. */
export const area = {
  plugin: {
    name: 'area',
    register(server) {
      server.route({
        method: 'GET',
        path: '/area/{id}',
        ...areaController
      })
    }
  }
}
