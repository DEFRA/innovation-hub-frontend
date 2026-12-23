import { teamsController } from './controller.js'

/** The ideas by delivery team, at /assess/teams (spec 003, FR-007). */
export const assessTeams = {
  plugin: {
    name: 'assess-teams',
    register(server) {
      server.route({
        method: 'GET',
        path: '/assess/teams',
        ...teamsController
      })
    }
  }
}
