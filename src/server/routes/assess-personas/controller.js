import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { personasQuery, personasView } from './personas-view.js'

/** The people with a data question, and the ideas that might answer it. */
export const personasController = {
  handler(request, h) {
    return contentPage(request, h, withSite(personasQuery), (content) =>
      h.view('assess-personas/index', personasView(content))
    )
  }
}
