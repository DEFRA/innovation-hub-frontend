import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { styleguideQuery, styleguideView } from './styleguide-view.js'

/** The style guide. */
export const styleguideController = {
  handler(request, h) {
    return contentPage(request, h, withSite(styleguideQuery), (content) =>
      h.view('styleguide/index', styleguideView(content))
    )
  }
}
