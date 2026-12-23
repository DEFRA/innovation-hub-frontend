import { workshopController } from './controller.js'

/** The workshop notes, at both of today's addresses: /workshop and /assess/workshop (FR-013). */
export const workshop = {
  plugin: {
    name: 'workshop',
    register(server) {
      server.route([
        { method: 'GET', path: '/workshop', ...workshopController },
        { method: 'GET', path: '/assess/workshop', ...workshopController }
      ])
    }
  }
}
