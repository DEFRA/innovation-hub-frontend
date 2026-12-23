/**
 * Puts ideas in horizon order, as today: each horizon in the content's order, with a move from one
 * to the next ("Now -> Next") between the two. A horizon not in the content comes after them all.
 *
 * @param {Array<{ data: { name: string } }>} horizons the horizon items, in order
 * @returns {(horizon: string) => number} the rank of an idea's horizon
 */
export function horizonRanker(horizons) {
  const names = horizons.map((horizon) => horizon.data.name)
  const last = names.length * 2

  return (horizon) => {
    const [from, to, ...rest] = horizon.split('->').map((part) => part.trim())
    const index = names.indexOf(from)
    if (index === -1 || rest.length > 0) return last
    if (to === undefined) return index * 2
    return names.indexOf(to) === index + 1 ? index * 2 + 1 : last
  }
}

/** The ideas sorted by horizon, keeping their order within one. */
export function byHorizon(ideas, rank, horizonOf) {
  return ideas.toSorted((a, b) => rank(horizonOf(a)) - rank(horizonOf(b)))
}
