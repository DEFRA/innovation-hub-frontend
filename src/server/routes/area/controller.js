import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { areaQuery, areaView } from './area-view.js'

/** An area's page, in the view for its template, each extending layouts/area.njk. */
export const areaController = {
  handler(request, h) {
    return contentPage(
      request,
      h,
      withSite(areaQuery(request.params.id)),
      (content) =>
        h.view(`area/${content.page.data.template}`, areaView(content))
    )
  }
}
