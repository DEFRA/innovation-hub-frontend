/**
 * The ideas live in the pack, by number: each experiment, and each numbered entry of an area's
 * groups, in number order.
 */
export function liveIdeas(areas, experiments) {
  return [
    ...new Set([
      ...experiments.map((experiment) => experiment.data.id),
      ...areas.flatMap((area) =>
        (area.data.groups ?? []).flatMap((group) =>
          group.entries.map((entry) => entry.idea).filter(Number.isInteger)
        )
      )
    ])
  ].sort((a, b) => a - b)
}

/**
 * An idea by its number: its title and its page, from its experiment. A number with no experiment
 * is an error, so a page never links to an idea that is not there.
 */
export function ideaLookup(experiments) {
  const byNumber = new Map(
    experiments.map((experiment) => [experiment.data.id, experiment])
  )
  return (id) => {
    const experiment = byNumber.get(id)
    if (!experiment) {
      throw new Error(`No experiment has the idea number ${id}`)
    }
    return {
      id,
      title: experiment.data.title,
      href: `/experiment/${experiment.key}`
    }
  }
}
