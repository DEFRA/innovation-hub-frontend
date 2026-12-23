import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { challengesQuery, challengesView } from './challenges-view.js'

/** The systemic challenge behind the pack's areas. */
export const challengesController = {
  handler(request, h) {
    return contentPage(request, h, withSite(challengesQuery), (content) =>
      h.view('challenges/index', challengesView(content))
    )
  }
}
