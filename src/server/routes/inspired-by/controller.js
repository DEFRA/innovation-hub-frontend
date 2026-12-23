import { contentPage } from '#/server/common/helpers/content.js'
import { withSite } from '#/server/common/helpers/site.js'
import { inspiredByQuery, inspiredByView } from './inspired-by-view.js'
import { storyQuery, storyView } from './story-view.js'

/** The stories: where the ideas came from. */
export const inspiredByController = {
  handler(request, h) {
    return contentPage(request, h, withSite(inspiredByQuery), (content) =>
      h.view('inspired-by/index', inspiredByView(content))
    )
  }
}

/** A part of a person's story, read by its own address. */
export const storyController = {
  handler(request, h) {
    const { person, part } = request.params
    const path = `/inspired-by/${person}${part === undefined ? '' : `/${part}`}`
    return contentPage(request, h, withSite(storyQuery(path)), (content) =>
      h.view('inspired-by/story', storyView(content))
    )
  }
}
