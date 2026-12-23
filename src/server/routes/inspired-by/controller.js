import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { inspiredByQuery, inspiredByView } from './inspired-by-view.js'

/** The stories: where the ideas came from. */
export const inspiredByController = {
  handler(request, h) {
    return contentPage(request, h, withSite(inspiredByQuery), (content) =>
      h.view('inspired-by/index', inspiredByView(content))
    )
  }
}
