import { assessHeader } from '#/server/common/helpers/assess-header.js'
import {
  byHorizon,
  horizonRanker
} from '#/server/common/helpers/filters/horizons.js'
import { siteContext } from '#/server/common/helpers/site.js'

/** What /assess/personas reads, with the shared parts (spec 003 research R2). */
export const personasQuery = {
  path: '/assess/personas',
  items: ['page/assess-navigation'],
  kinds: ['persona', 'originalExperiment', 'horizon']
}

const pad = (number) => String(number).padStart(2, '0')

// Today's notes may start with a star, which the page leaves out
const withoutStar = (note) => note.replace(/^★\s*/, '')

/** The /assess/personas page's context, from content read with `withSite(personasQuery)`. */
export function personasView(content) {
  const site = siteContext(content)
  const { text } = content.page.data
  const ideaByNumber = new Map(
    content.kinds.originalExperiment.map((idea) => [idea.data.id, idea])
  )
  const rank = horizonRanker(content.kinds.horizon)

  return {
    site,
    meta: { title: text.pageTitle, description: text.pageDescription },
    pageClass: 'persona-page',
    header: assessHeader(
      content.items['page/assess-navigation'],
      '/assess/personas'
    ),
    text,
    personas: content.kinds.persona.map((persona, index) => {
      // The ideas that answer this person's question, as today: an idea not in the pack is left out
      const answers = persona.data.matches
        .filter((match) => match.fit === 'answers')
        .map((match) => ({ match, idea: ideaByNumber.get(match.idea) }))
        .filter(({ idea }) => idea)
      const directCount = persona.data.matches.filter(
        (match) => match.fit === 'answers'
      ).length

      return {
        key: persona.key,
        number: pad(index + 1),
        portrait: persona.media[persona.data.image],
        directCount,
        ...persona.data,
        answers: byHorizon(answers, rank, ({ idea }) => idea.data.horizon).map(
          ({ match, idea }) => ({
            number: idea.data.id,
            slug: idea.key,
            title: idea.data.title,
            horizon: idea.data.horizon,
            colour: idea.data.cardColour,
            note: withoutStar(match.note)
          })
        )
      }
    })
  }
}
