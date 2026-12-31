import Boom from '@hapi/boom'
import Joi from 'joi'

import { config } from '#/config/config.js'
import { readContent } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import {
  experimentQuery,
  experimentView
} from '#/server/routes/experiment/experiment-view.js'

/**
 * Shows a card as readers will see its page, with the experiment page's own template and the
 * same content beside it, under a banner that says it is a preview. What the editor adds at
 * review, its number, place and illustration, shows as a placeholder until then. Never stored by
 * a browser or a cache: a draft changes, and is not for readers.
 */
export const previewController = {
  options: {
    cache: { otherwise: 'no-store' },
    validate: {
      params: Joi.object({ id: Joi.string().guid().required() }),
      failAction: () => {
        throw Boom.notFound()
      }
    }
  },
  async handler(request, h) {
    // What an experiment's page reads, without an address: the card is the page
    const { items, kinds } = withSite(experimentQuery('preview'))
    const content = await readContent(
      request,
      { items, kinds },
      { from: `/playcards/${request.params.id}/view`, refusedIsNotFound: true }
    )

    return h.view('preview/index', {
      ...experimentView(content),
      cardUrl: new URL(`/cards/${request.params.id}`, config.get('admin.url'))
        .href
    })
  }
}
