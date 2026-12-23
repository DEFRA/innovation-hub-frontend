import { liveIdeas } from '#/server/common/helpers/ideas.js'
import { siteContext } from '#/server/common/helpers/site.js'

/** What the home page reads, with the shared parts (spec 003 research R2). */
export const homeQuery = {
  path: '/',
  items: ['investment/investment'],
  kinds: ['experiment', 'inspirationPerson', 'scoredItem', 'canvas']
}

const byKey = (items) => new Map(items.map((item) => [item.key, item]))

function find(map, key, what) {
  if (!map.has(key)) {
    throw new Error(`The home page names a missing ${what}: ${key}`)
  }
  return map.get(key)
}

/**
 * The number an area card counts: a themes area's entries, or the experiments that belong to any
 * other area, and the name of the copy that says so, singular or plural.
 */
function areaCount(area, experiments) {
  const themes = area.data.template === 'themes'
  const count = themes
    ? area.data.groups.reduce((sum, group) => sum + group.entries.length, 0)
    : experiments.filter((experiment) => experiment.data.area === area.key)
        .length
  const unit = themes ? 'Entr' : 'Card'
  const ending = themes ? { one: 'y', many: 'ies' } : { one: '', many: 's' }
  return {
    count,
    countText: `areaCardCount${unit}${count === 1 ? ending.one : ending.many}`
  }
}

/** The home page's context, from content read with `withSite(homeQuery)`. */
export function homeView(content) {
  const site = siteContext(content)
  const { area: areas, experiment: experiments } = content.kinds
  const pages = new Set(experiments.map((experiment) => experiment.key))
  const { landing: packLanding } = content.items['pack/pack'].data
  // A suggested start links to its experiment only while it has a page: not a hidden card's
  const landing = {
    ...packLanding,
    sections: packLanding.sections.map((section) => ({
      ...section,
      ...(section.starts && {
        starts: section.starts.map(({ slug, ...start }) => ({
          ...start,
          ...(pages.has(slug) && { slug })
        }))
      })
    }))
  }
  const people = content.kinds.inspirationPerson
  const peopleByKey = byKey(people)
  const scored = content.kinds.scoredItem
  const scoredByKey = byKey(scored)
  const canvases = byKey(content.kinds.canvas)
  const [firstTier] =
    content.items['investment/investment'].data.recommendations

  const portrait = (person) => person.media[person.data.portrait]

  return {
    site,
    meta: {
      title: site.text.metaTitle,
      description: site.text.metaDescription
    },
    text: content.page.data.text,
    contentDate: content.version.contentDate,
    landing,
    // Each voice asks its question; everyone else is a face in the strip below
    voices: landing.voices
      .map((key) => find(peopleByKey, key, 'person'))
      .filter((person) => person.data.question)
      .map((person) => ({
        name: person.data.name,
        question: person.data.question,
        portrait: portrait(person)
      })),
    faces: people
      .filter((person) => !landing.voices.includes(person.key))
      .map(portrait),
    ideaCount: liveIdeas(areas, experiments).length,
    // The first suggested starts, numbered and coloured as on the scoring chart
    starts: firstTier.items.map(({ scored: key }) => {
      const item = find(scoredByKey, key, 'scored item')
      return {
        number: scored.indexOf(item) + 1,
        label: item.data.label,
        colour: find(canvases, item.data.canvas, 'canvas').data.colour
      }
    }),
    areas: areas.map((area) => ({
      key: area.key,
      number: area.data.number,
      eyebrow: area.data.eyebrow,
      name: area.data.name,
      standfirst: area.data.standfirst,
      colour: area.data.colour,
      ...areaCount(area, experiments)
    }))
  }
}
