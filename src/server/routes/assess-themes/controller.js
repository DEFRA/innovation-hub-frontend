import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { themesQuery, themesView } from './themes-view.js'

/** The ideas grouped by theme. */
export const themesController = {
  handler(request, h) {
    return contentPage(request, h, withSite(themesQuery), (content) =>
      h.view('assess-themes/index', themesView(content))
    )
  }
}
