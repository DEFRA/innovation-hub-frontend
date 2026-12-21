import { mediaController } from './controller.js'

export const media = {
  plugin: {
    name: 'media',
    register(server) {
      server.route({
        method: 'GET',
        path: '/media/{key*}',
        ...mediaController
      })
    }
  }
}
