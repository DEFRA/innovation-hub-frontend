import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { aboutQuery, aboutView } from './about-view.js'

/** How Wayfinders could support Defra. */
export const aboutController = {
  handler(request, h) {
    return contentPage(request, h, withSite(aboutQuery), (content) =>
      h.view('about/index', aboutView(content))
    )
  }
}
