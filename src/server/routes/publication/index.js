import { publicationController } from './controller.js'

/** The printable pack, at /publication. */
export const publication = {
  plugin: {
    name: 'publication',
    register(server) {
      server.route({
        method: 'GET',
        path: '/publication',
        ...publicationController
      })
    }
  }
}
