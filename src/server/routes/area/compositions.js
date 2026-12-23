/**
 * What each area template lays out, from the area and the content read with it. Each takes the
 * area item and the page's content, and gives what its view needs.
 */

/** An experiment's number as the pack shows it: two digits at least. */
export const ideaNumber = (id) => String(id).padStart(2, '0')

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
  const shared = (area.data.alsoShows ?? []).map((id) => {
    if (!byId.has(id)) {
      throw new Error(`Area ${area.key} also shows a missing experiment: ${id}`)
    }
    const experiment = byId.get(id)
    const home = areas.get(experiment.data.area)
    return experimentCard(experiment, home.key === area.key ? undefined : home)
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

export const compositions = { sequencing, hub }
