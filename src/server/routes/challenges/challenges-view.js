import { siteContext } from '#/server/common/helpers/site.js'
import { staticHeader } from '#/server/common/helpers/static-header.js'

/** What the page reads, with the shared parts (spec 003 research R2). */
export const challengesQuery = { path: '/challenges' }

// The impact levels the leverage table colours, each named by its label in lower case with
// hyphens: "Very high" is very-high
const impactLevels = ['transformational', 'very-high', 'high']

function impactLevel(label) {
  const level = label.toLowerCase().replaceAll(' ', '-')
  if (!impactLevels.includes(level)) {
    throw new Error(`The leverage table has no colour for the impact ${label}`)
  }
  return level
}

/**
 * The root causes, from the copy's lists in step: each cause's title, its paragraphs, and what
 * some causes add (bullets, the integration list, an emphasised line or a quote).
 */
function causes(text) {
  return text.causeTitles.map((title, index) => {
    const number = index + 1
    const named = (name) => text[`cause${number}${name}`]
    return {
      title,
      paragraphs: named('Paragraphs') ?? [],
      emphasis: named('Emphasis'),
      bullets: named('Bullets'),
      integration: named('IntegrationRoles')?.map((role, place) => ({
        role,
        work: named('IntegrationWork')[place]
      })),
      quote: named('Quote')
    }
  })
}

/** The challenges page's context, from content read with `withSite(challengesQuery)`. */
export function challengesView(content) {
  const { text } = content.page.data
  return {
    site: siteContext(content),
    meta: { title: text.metaTitle, description: text.metaDescription },
    header: staticHeader(text),
    text,
    causes: causes(text),
    leverage: text.leveragePoints.map((point, index) => ({
      point,
      impact: text.leverageImpacts[index],
      level: impactLevel(text.leverageImpacts[index]),
      why: text.leverageWhys[index]
    }))
  }
}
