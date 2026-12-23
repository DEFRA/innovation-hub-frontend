import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { pipelineCheckQuery, pipelineCheckView } from './pipeline-check-view.js'

/** Every idea compared with the work already in the pipeline, for one rating or all. */
export const pipelineCheckController = {
  handler(request, h) {
    return contentPage(request, h, withSite(pipelineCheckQuery), (content) =>
      h.view('pipeline-check/index', pipelineCheckView(content, request.query))
    )
  }
}
