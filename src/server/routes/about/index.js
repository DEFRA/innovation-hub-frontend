import { aboutController } from './controller.js'

/** The about page, at /about. */
export const about = {
  plugin: {
    name: 'about',
    register(server) {
      server.route({ method: 'GET', path: '/about', ...aboutController })
    }
  }
}
