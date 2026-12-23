import { assessHeader } from '#/server/common/helpers/assess-header.js'
import { siteContext } from '#/server/common/helpers/site.js'

/** What /assess/themes reads, with the shared parts (spec 003 research R2). */
export const themesQuery = {
  path: '/assess/themes',
  items: ['page/assess-navigation'],
  kinds: ['theme', 'originalExperiment']
}

const pad = (number) => String(number).padStart(2, '0')

/** The /assess/themes page's context, from content read with `withSite(themesQuery)`. */
export function themesView(content) {
  const site = siteContext(content)
  const { text } = content.page.data
  const ideaByNumber = new Map(
    content.kinds.originalExperiment.map((idea) => [idea.data.id, idea])
  )

  return {
    site,
    meta: { title: text.pageTitle, description: text.pageDescription },
    pageClass: 'theme-page',
    header: assessHeader(
      content.items['page/assess-navigation'],
      '/assess/themes'
    ),
    text,
    themes: content.kinds.theme.map((theme, index) => ({
      key: theme.key,
      number: pad(index + 1),
      title: theme.data.title,
      summary: theme.data.summary,
      // In the theme's order, as today: an idea not in the pack is left out
      ideas: theme.data.ideas
        .map((number) => ideaByNumber.get(number))
        .filter(Boolean)
        .map((idea) => ({
          number: idea.data.id,
          slug: idea.key,
          title: idea.data.title,
          proposition: idea.data.proposition,
          horizon: idea.data.horizon,
          colour: idea.data.cardColour,
          illustration: idea.media[idea.data.illustration]
        }))
    }))
  }
}
