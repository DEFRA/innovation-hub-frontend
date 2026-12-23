import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { experimentQuery, experimentView } from './experiment-view.js'

/** An experiment's page. An old or merged address answers 301 to the current one. */
export const experimentController = {
  handler(request, h) {
    return contentPage(
      request,
      h,
      withSite(experimentQuery(request.params.slug)),
      (content) => h.view('experiment/index', experimentView(content))
    )
  }
}
