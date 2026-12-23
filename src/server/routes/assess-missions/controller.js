import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { missionsQuery, missionsView } from './missions-view.js'

/** The ideas by the mission they might help, filtered by the address's mission and search. */
export const missionsController = {
  handler(request, h) {
    return contentPage(request, h, withSite(missionsQuery), (content) =>
      h.view('assess-missions/index', missionsView(content, request.query))
    )
  }
}
