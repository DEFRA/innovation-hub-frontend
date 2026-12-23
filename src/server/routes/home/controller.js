import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { homeQuery, homeView } from './home-view.js'

/** The pack's home page: the hero, the briefing, the two signposts and the areas. */
export const homeController = {
  handler(request, h) {
    return contentPage(request, h, withSite(homeQuery), (content) =>
      h.view('home/index', homeView(content))
    )
  }
}
