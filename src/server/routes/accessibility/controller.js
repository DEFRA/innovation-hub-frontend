import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { accessibilityQuery, accessibilityView } from './accessibility-view.js'

/** The accessibility statement. */
export const accessibilityController = {
  handler(request, h) {
    return contentPage(request, h, withSite(accessibilityQuery), (content) =>
      h.view('accessibility/index', accessibilityView(content))
    )
  }
}
