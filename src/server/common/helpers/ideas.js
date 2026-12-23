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
 * An idea by its number: its title and its page, from its experiment. An idea with no page, such
 * as a card an editor has hidden, is named without a link: by its original idea's title, or its
 * entry in an area. A number named nowhere is an error.
 */
export function ideaLookup(experiments, { originals = [], areas = [] } = {}) {
  const byNumber = new Map(
    experiments.map((experiment) => [experiment.data.id, experiment])
  )
  const names = new Map([
    ...areas.flatMap((area) =>
      (area.data.groups ?? []).flatMap((group) =>
        group.entries
          .filter((entry) => Number.isInteger(entry.idea))
          .map((entry) => [entry.idea, entry.title])
      )
    ),
    ...originals.map((original) => [original.data.id, original.data.title])
  ])
  return (id) => {
    const experiment = byNumber.get(id)
    if (experiment) {
      return {
        id,
        title: experiment.data.title,
        href: `/experiment/${experiment.key}`
      }
    }
    if (!names.has(id)) {
      throw new Error(`No experiment has the idea number ${id}`)
    }
    return { id, title: names.get(id) }
  }
}
