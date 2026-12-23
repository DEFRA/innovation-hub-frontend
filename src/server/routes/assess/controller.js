import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { assessQuery, assessView } from './assess-view.js'

/** The assessment of every candidate, filtered by the address's portfolio call and search. */
export const assessController = {
  handler(request, h) {
    return contentPage(request, h, withSite(assessQuery), (content) =>
      h.view('assess/index', assessView(content, request.query))
    )
  }
}
