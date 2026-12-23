import { pipelineCheckController } from './controller.js'

/** The pipeline check, at /how-we-got-here/pipeline-check, filtered by `rating`. */
export const pipelineCheck = {
  plugin: {
    name: 'pipeline-check',
    register(server) {
      server.route({
        method: 'GET',
        path: '/how-we-got-here/pipeline-check',
        ...pipelineCheckController
      })
    }
  }
}
