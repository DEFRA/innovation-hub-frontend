import { howWeGotHereController } from './controller.js'

/** How we got here, at /how-we-got-here. */
export const howWeGotHere = {
  plugin: {
    name: 'how-we-got-here',
    register(server) {
      server.route({
        method: 'GET',
        path: '/how-we-got-here',
        ...howWeGotHereController
      })
    }
  }
}
