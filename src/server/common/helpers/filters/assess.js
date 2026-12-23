import { chosen, search } from './query.js'

/**
 * A signal's level from its score out of 5, as today: 4 or more is high, 3 or more medium, and
 * anything less low.
 */
export function signalLevel(score) {
  if (score >= 4) return 'high'
  if (score >= 3) return 'medium'
  return 'low'
}

/** An assessment's three signals: value, evidence and learnability. */
export function signalLevels({
  prize,
  leverage,
  problem,
  mechanism,
  learnability
}) {
  return {
    value: signalLevel((prize + leverage) / 2),
    evidence: signalLevel((problem + mechanism) / 2),
    learnability: signalLevel(learnability)
  }
}

/**
 * The candidates /assess shows (research R8): each assessment, in order, with its idea, for one
 * portfolio call (`call`) or all, whose idea's title contains the search (`q`), lower-cased and not
 * trimmed. The call buttons count every assessment, whatever the search.
 *
 * @param {Record<string, unknown>} query the request's query parameters
 * @param {{ assessments: object[], ideas: object[], calls: object[] }} content the items
 */
export function filterAssessments(query, { assessments, ideas, calls }) {
  const call = chosen(
    query.call,
    calls.map((item) => item.key)
  )
  const q = search(query.q)
  const ideaByNumber = new Map(ideas.map((idea) => [idea.data.id, idea]))

  const rows = assessments
    .map((assessment) => ({
      assessment,
      idea: ideaByNumber.get(Number(assessment.key))
    }))
    .filter(
      ({ assessment, idea }) =>
        idea &&
        (call === undefined || assessment.data.call === call) &&
        idea.data.title.toLowerCase().includes(q.toLowerCase())
    )

  return {
    call,
    q,
    rows,
    total: assessments.length,
    counts: new Map(
      calls.map((item) => [
        item.key,
        assessments.filter((assessment) => assessment.data.call === item.key)
          .length
      ])
    )
  }
}
