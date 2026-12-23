import { siteContext } from '#/server/common/helpers/site.js'
import { staticHeader } from '#/server/common/helpers/static-header.js'

/** What the page reads, with the shared parts (spec 003 research R2). */
export const aboutQuery = { path: '/about' }

/** The about page's context, from content read with `withSite(aboutQuery)`. */
export function aboutView(content) {
  const { text, prose } = content.page.data
  return {
    site: siteContext(content),
    meta: { title: text.metaTitle, description: text.metaDescription },
    header: staticHeader(text),
    text,
    prose,
    // The offers are three lists in step: each offer's mission, title and body
    offers: text.offerTitles.map((title, index) => ({
      title,
      mission: text.offerMissions[index],
      body: text.offerBodies[index]
    }))
  }
}
