import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { howWeGotHereQuery, howWeGotHereView } from './how-we-got-here-view.js'

/** How the working group went from every idea in the pack to a shortlist. */
export const howWeGotHereController = {
  handler(request, h) {
    return contentPage(request, h, withSite(howWeGotHereQuery), (content) =>
      h.view('how-we-got-here/index', howWeGotHereView(content))
    )
  }
}
