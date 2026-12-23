import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { workshopQuery, workshopView } from './workshop-view.js'

/** Workshop notes against each idea, kept in the reader's browser. */
export const workshopController = {
  handler(request, h) {
    return contentPage(request, h, withSite(workshopQuery), (content) =>
      h.view('workshop/index', workshopView(content))
    )
  }
}
