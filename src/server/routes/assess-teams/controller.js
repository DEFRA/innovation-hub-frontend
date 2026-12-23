import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { teamsQuery, teamsView } from './teams-view.js'

/** The ideas by the team that might try each first, filtered by the address's team and search. */
export const teamsController = {
  handler(request, h) {
    return contentPage(request, h, withSite(teamsQuery), (content) =>
      h.view('assess-teams/index', teamsView(content, request.query))
    )
  }
}
