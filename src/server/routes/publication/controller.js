import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { publicationQuery, publicationView } from './publication-view.js'

/** The printable pack, of one area when `?area=` names one. */
export const publicationController = {
  handler(request, h) {
    return contentPage(request, h, withSite(publicationQuery), (content) =>
      h.view('publication/index', publicationView(content, request.query))
    )
  }
}
