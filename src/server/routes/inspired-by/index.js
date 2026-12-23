import { inspiredByController } from './controller.js'

/** The stories page, at /inspired-by. */
export const inspiredBy = {
  plugin: {
    name: 'inspired-by',
    register(server) {
      server.route({
        method: 'GET',
        path: '/inspired-by',
        ...inspiredByController
      })
    }
  }
}
