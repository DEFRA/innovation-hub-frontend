import { inspiredByController, storyController } from './controller.js'

/**
 * The stories page, at /inspired-by, and each part of a person's story, at
 * /inspired-by/<person> and /inspired-by/<person>/<part>.
 */
export const inspiredBy = {
  plugin: {
    name: 'inspired-by',
    register(server) {
      server.route([
        { method: 'GET', path: '/inspired-by', ...inspiredByController },
        { method: 'GET', path: '/inspired-by/{person}', ...storyController },
        {
          method: 'GET',
          path: '/inspired-by/{person}/{part}',
          ...storyController
        }
      ])
    }
  }
}
