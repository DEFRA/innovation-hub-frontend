import { personasController } from './controller.js'

/** The ideas by person, at /assess/personas (spec 003, FR-007). */
export const assessPersonas = {
  plugin: {
    name: 'assess-personas',
    register(server) {
      server.route({
        method: 'GET',
        path: '/assess/personas',
        ...personasController
      })
    }
  }
}
