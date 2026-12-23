import { byHorizon, horizonRanker } from './horizons.js'
import { chosen, search } from './query.js'

/**
 * The lanes /assess/teams shows (research R8). Each idea's team fit, in order, is a candidate if
 * its lead team is the one chosen (`team`, by key), or any, and its idea's title and proposition
 * contain the search (`q`), lower-cased and not trimmed.
 *
 * Each team is a lane of its candidates in horizon order; a lane with none is dropped. The team
 * buttons count every fit, whatever the search.
 *
 * @param {Record<string, unknown>} query the request's query parameters
 * @param {{ fits: object[], ideas: object[], assessments: object[], teams: object[], horizons: object[] }} content the items
 */
export function filterTeams(
  query,
  { fits, ideas, assessments, teams, horizons }
) {
  const team = chosen(
    query.team,
    teams.map((item) => item.key)
  )
  const q = search(query.q)
  const rank = horizonRanker(horizons)
  const ideaByNumber = new Map(ideas.map((idea) => [idea.data.id, idea]))
  const assessmentByKey = new Map(
    assessments.map((assessment) => [assessment.key, assessment])
  )

  const candidates = fits
    .map((fit) => ({
      fit,
      idea: ideaByNumber.get(Number(fit.key)),
      assessment: assessmentByKey.get(fit.key)
    }))
    .filter(
      ({ fit, idea }) =>
        idea &&
        (team === undefined || fit.data.lead === team) &&
        `${idea.data.title} ${idea.data.proposition}`
          .toLowerCase()
          .includes(q.toLowerCase())
    )

  const lanes = teams
    .map((item) => ({
      team: item,
      candidates: byHorizon(
        candidates.filter(({ fit }) => fit.data.lead === item.key),
        rank,
        ({ idea }) => idea.data.horizon
      )
    }))
    .filter((lane) => lane.candidates.length > 0)

  return {
    team,
    q,
    lanes,
    single: team !== undefined,
    shown: candidates.length,
    total: fits.length,
    counts: new Map(
      teams.map((item) => [
        item.key,
        fits.filter((fit) => fit.data.lead === item.key).length
      ])
    )
  }
}
