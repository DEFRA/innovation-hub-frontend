import { missionsController } from './controller.js'

/** The ideas by mission, at /assess/missions (spec 003, FR-007). */
export const assessMissions = {
  plugin: {
    name: 'assess-missions',
    register(server) {
      server.route({
        method: 'GET',
        path: '/assess/missions',
        ...missionsController
      })
    }
  }
}
