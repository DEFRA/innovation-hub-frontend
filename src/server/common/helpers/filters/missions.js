import { byHorizon, horizonRanker } from './horizons.js'
import { chosen, search } from './query.js'

/**
 * The groups /assess/missions shows (research R8). An idea with a mission and a value chain is a
 * candidate if it is first placed against the mission chosen (`mission`, by key), or any, and its
 * title, proposition and rationale contain the search (`q`), trimmed and lower-cased.
 *
 * Each mission is a group of its candidates in horizon order, counting every idea first placed
 * against it. With a mission chosen, only groups with candidates show; otherwise every group
 * does, so an empty one can say so.
 *
 * @param {Record<string, unknown>} query the request's query parameters
 * @param {{ ideas: object[], missions: object[], horizons: object[] }} content the items
 */
export function filterMissions(query, { ideas, missions, horizons }) {
  const mission = missions.find(
    (item) =>
      item.key ===
      chosen(
        query.mission,
        missions.map((each) => each.key)
      )
  )
  const q = search(query.q)
  const words = q.trim().toLowerCase()
  const rank = horizonRanker(horizons)
  const firstMission = (idea) => idea.data.strategy?.primaryMission

  const candidates = ideas.filter((idea) => {
    const { strategy, value } = idea.data
    if (!strategy || !value) return false
    const text =
      `${idea.data.title} ${idea.data.proposition} ${strategy.rationale}`.toLowerCase()
    return (
      (mission === undefined ||
        strategy.primaryMission === mission.data.code) &&
      text.includes(words)
    )
  })

  const groups = missions
    .map((item) => ({
      mission: item,
      ideas: byHorizon(
        candidates.filter((idea) => firstMission(idea) === item.data.code),
        rank,
        (idea) => idea.data.horizon
      ),
      total: ideas.filter((idea) => firstMission(idea) === item.data.code)
        .length
    }))
    .filter((group) => mission === undefined || group.ideas.length > 0)

  return {
    mission: mission?.key,
    q,
    groups,
    shown: candidates.length,
    total: ideas.length,
    counts: new Map(
      missions.map((item) => [
        item.key,
        ideas.filter((idea) => firstMission(idea) === item.data.code).length
      ])
    )
  }
}
