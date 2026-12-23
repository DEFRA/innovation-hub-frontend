import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { highlightParts } from '#/server/common/helpers/highlight.js'
import { siteContext } from '#/server/common/helpers/site.js'
import { toneClass } from '#/server/common/helpers/style-tokens.js'
import { connectionMap } from './connection-map.js'

/** What the stories page reads, with the shared parts (spec 003 research R2). */
export const inspiredByQuery = {
  path: '/inspired-by',
  kinds: ['inspirationPerson', 'inspirationLane', 'visionOutcome', 'experiment']
}

// A person's link: their story, or their place in a lane on this page
const personHref = (person) => person.data.link ?? `#person-${person.key}`

/**
 * The stories page, from content read with `withSite(inspiredByQuery)`: why the people matter,
 * the map of who inspired what, and a lane for each area with its people and ideas.
 */
export function inspiredByView(content) {
  const text = content.page.data.text
  const people = new Map(
    content.kinds.inspirationPerson.map((person) => [person.key, person])
  )
  const areas = new Map(content.kinds.area.map((area) => [area.key, area]))
  const experiments = new Map(
    content.kinds.experiment.map((experiment) => [
      experiment.data.id,
      experiment
    ])
  )
  const laneKeys = new Set(content.kinds.inspirationLane.map(({ key }) => key))

  const portrait = (person) => person.media[person.data.portrait]
  const findPerson = (key) => {
    if (!people.has(key)) {
      throw new Error(`The stories page names a missing person: ${key}`)
    }
    return people.get(key)
  }

  const lanes = content.kinds.inspirationLane.map((lane) => {
    const area = areas.get(lane.data.area)
    if (!area) {
      throw new Error(`An inspiration lane names a missing area: ${lane.key}`)
    }
    // Ideas without a page in the pack are left out, as today
    const ideas = lane.data.ideas
      .filter((id) => experiments.has(id))
      .map((id) => ({
        id,
        title: experiments.get(id).data.title,
        href: `/experiment/${experiments.get(id).key}`
      }))
    const isBranch = laneKeys.has(lane.data.branchFrom)
    const name = lane.data.title ?? area.data.name
    return {
      key: lane.key,
      name,
      number: area.data.number,
      isBranch,
      // A wild card shown on its own leads to its idea rather than to the whole area
      href: lane.data.title ? ideas[0]?.href : `/area/${area.key}`,
      washClass: `colour-wash-${area.data.colour}`,
      toneClass: toneClass(area.data.colour),
      theme: lane.data.theme,
      spark: lane.data.spark,
      ideas,
      experimentsLabel:
        lane.data.ideas.length === 1
          ? text.laneExperimentsLabelOne
          : text.laneExperimentsLabelMany,
      peopleLabel: fillPlaceholders(text.lanePeopleLabel, { areaName: name }),
      people: lane.data.people.map(({ person: key, link }) => {
        const person = findPerson(key)
        return {
          key,
          name: person.data.name,
          role: person.data.role,
          question: person.data.question,
          portrait: portrait(person),
          href: person.data.link,
          isTied: link === 'tied'
        }
      }),
      map: lane.data.map,
      mapPeople: lane.data.people,
      branchFrom: lane.data.branchFrom
    }
  })

  const map = connectionMap({
    people: content.kinds.inspirationPerson.map((person) => ({
      key: person.key,
      name: person.data.name
    })),
    lanes: lanes.map(({ key, map: box, mapPeople, branchFrom }) => ({
      key,
      map: box,
      people: mapPeople,
      branchFrom
    }))
  })

  return {
    site: siteContext(content),
    meta: { title: text.metaTitle, description: text.metaDescription },
    pageClass: 'inspo-page',
    current: 'stories',
    hideOnScroll: true,
    mainModule: 'scroll-memory',
    text,
    heroTitle: highlightParts(text.heroTitle, [text.heroTitleHighlight]),
    whyBody: highlightParts(text.whyBody, text.whyBodyHighlights),
    outcomes: content.kinds.visionOutcome.map((outcome) => ({
      outcome: outcome.data.outcome,
      people: outcome.data.people.map(findPerson).map((person) => ({
        name: person.data.name,
        portrait: portrait(person)
      }))
    })),
    map: {
      ...map,
      areas: map.areas.map((box, index) => {
        const lane = lanes[index]
        const areaLabel = lane.branchFrom
          ? text.mapWildCardLabel
          : fillPlaceholders(text.mapAreaLabel, { areaNumber: lane.number })
        return {
          ...box,
          toneClass: lane.toneClass,
          isBranch: Boolean(lane.branchFrom),
          // The link's name holds the words the box shows, in order, so a reader can say what they
          // see (WCAG 2.5.3)
          linkLabel: fillPlaceholders(text.mapAreaLinkLabel, {
            areaLabel,
            areaName: box.lines.map((line) => line.text).join(' ')
          }),
          label: { ...box.label, text: areaLabel }
        }
      }),
      people: map.people.map((spot) => {
        const person = people.get(spot.key)
        return {
          ...spot,
          href: personHref(person),
          portrait: portrait(person),
          linkLabel: fillPlaceholders(text.mapPersonLinkLabel, {
            personName: person.data.name,
            personRole: person.data.role
          })
        }
      })
    },
    lanes
  }
}
