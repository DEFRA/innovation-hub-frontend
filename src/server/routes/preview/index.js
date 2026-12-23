import { previewController } from './controller.js'

/**
 * A card's preview, at /preview/cards/{id}: the card as its page will look, for its author or an
 * editor. Signing in needs the reader role, as every page does; the backend answers only the
 * card's author or an editor, and 404 to anyone else.
 */
export const preview = {
  plugin: {
    name: 'preview',
    register(server) {
      server.route({
        method: 'GET',
        path: '/preview/cards/{id}',
        ...previewController
      })
    }
  }
}
