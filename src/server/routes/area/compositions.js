import { ideaNumber } from '#/config/nunjucks/filters/idea-number.js'

/**
 * What each area template lays out, from the area and the content read with it. Each takes the
 * area item and the page's content, and gives what its view needs.
 */

/**
 * An experiment's card. One shown from another area keeps that area's colour and says where it
 * lives.
 */
export function experimentCard(experiment, home) {
  return {
    slug: experiment.key,
    number: ideaNumber(experiment.data.id),
    title: experiment.data.title,
    note: experiment.data.roleNote,
    illustration: experiment.media[experiment.data.example.illustration],
    ...(home && { home: { name: home.data.name, colour: home.data.colour } })
  }
}

const inArea = (area, content) =>
  content.kinds.experiment.filter(({ data }) => data.area === area.key)

const withRole = (experiments, role) =>
  experiments.filter(({ data }) => data.role === role)

/** One foundation, then its extension, then what they make possible. */
function sequencing(area, content) {
  const experiments = inArea(area, content)
  const [core] = withRole(experiments, 'core')
  const [next] = withRole(experiments, 'next-phase')
  const unlocked = withRole(experiments, 'unlocked').map((experiment) =>
    experimentCard(experiment)
  )
  return {
    core: core && experimentCard(core),
    next: next && experimentCard(next),
    unlocked,
    // One follow-on card gets a straight connector and singular wording; two or more fork
    single: unlocked.length === 1
  }
}

// The stylesheet places branch arrows for up to this many flavours (tokens/_branches.scss)
const mostBranches = 8

/** One capability, then the flavours of question it answers, from this area and others. */
function hub(area, content) {
  const experiments = inArea(area, content)
  const [core] = withRole(experiments, 'core')
  const byId = new Map(
    content.kinds.experiment.map((item) => [item.data.id, item])
  )
  const areas = new Map(content.kinds.area.map((item) => [item.key, item]))

  // Experiments from other areas that use the same capability come first
  // One with no page, such as a card an editor has hidden, is left out
  const shared = (area.data.alsoShows ?? [])
    .filter((id) => byId.has(id))
    .map((id) => {
      const experiment = byId.get(id)
      const home = areas.get(experiment.data.area)
      return experimentCard(
        experiment,
        home.key === area.key ? undefined : home
      )
    })
  const flavours = [
    ...shared,
    ...withRole(experiments, 'flavour').map((experiment) =>
      experimentCard(experiment)
    )
  ]
  if (flavours.length > mostBranches) {
    throw new Error(
      `Area ${area.key} has ${flavours.length} flavours; the hub draws ${mostBranches} at most`
    )
  }

  // Equal-height question rows keep each branch at its card's centre
  const centres = flavours.map(
    (_, index) => ((index + 0.5) / flavours.length) * 100
  )
  const branchPath =
    centres.length > 0
      ? `M0 50H45 M45 ${centres[0]}V${centres.at(-1)} ${centres.map((y) => `M45 ${y}H100`).join(' ')}`
      : ''

  return {
    core: core && experimentCard(core),
    flavours,
    branchPath,
    branches: flavours.map(
      (_, index) => `branch-${index + 1}-of-${flavours.length}`
    )
  }
}

const experimentsById = (content) =>
  new Map(content.kinds.experiment.map((item) => [item.data.id, item]))

/** The concept video the stages area links to, when the content has one. */
function conceptVideo(content) {
  const { data, media } = content.items['page/area-page']
  if (!data.media?.conceptVideo) return undefined
  return {
    src: media[data.media.conceptVideo],
    poster: media[data.media.conceptVideoPoster],
    captions: media[data.media.conceptVideoCaptions]
  }
}

/**
 * The stages of a loop, each led by an experiment, with its question. A stage led by one of this
 * area's experiments with alternatives shows the ways to answer it.
 */
function stages(area, content) {
  const byId = experimentsById(content)

  return {
    // The standfirst's second paragraph introduces the loop
    loopContext: area.data.standfirst[1],
    video: conceptVideo(content),
    // A stage whose experiment has no page, such as a card an editor has hidden, is left out
    stages: (area.data.loop ?? [])
      .filter(({ idea }) => byId.has(idea))
      .map(({ question, idea }) => {
        const experiment = byId.get(idea)
        const { examples = [], examplesNote } = experiment.data
        const nested = experiment.data.area === area.key && examples.length > 0
        return {
          ...experimentCard(experiment),
          question,
          ...(nested && {
            alternatives: examples.map((example) => ({
              id: example.id,
              title: example.title,
              line: example.line,
              reachFor: example.reachFor,
              limit: example.limit,
              illustration: experiment.media[example.illustration]
            })),
            alternativesNote: examplesNote
          })
        }
      })
  }
}

/**
 * Groups of ideas, numbered unless the area says not. An entry whose idea has a page links to
 * it; one with no idea number is new.
 */
function themes(area, content) {
  const byId = experimentsById(content)
  const numbered = !area.data.groupsUnnumbered

  return {
    numbered,
    groups: (area.data.groups ?? []).map((group, index) => ({
      number: `0${index + 1}`,
      id: index + 1,
      name: group.name,
      note: group.note,
      count: group.entries.length,
      entries: group.entries.map((entry) => ({
        number: entry.idea === undefined ? undefined : ideaNumber(entry.idea),
        title: entry.title,
        line: entry.line,
        status: entry.status,
        href: byId.has(entry.idea)
          ? `/experiment/${byId.get(entry.idea).key}`
          : undefined
      }))
    }))
  }
}

/** Every one of the area's experiments, as a card for inspiration. */
function wild(area, content) {
  return {
    cards: inArea(area, content).map((experiment) => ({
      ...experimentCard(experiment),
      id: experiment.data.id
    }))
  }
}

export const compositions = { sequencing, hub, stages, themes, wild }
