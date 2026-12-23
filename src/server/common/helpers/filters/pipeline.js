import { chosen } from './query.js'

/** The ratings, most serious first, as the summary and the filter list them. */
export const ratingOrder = ['coordinate', 'check', 'clear']

/**
 * The pipeline check's areas for one rating (`rating`), or all (research R8). An area with no
 * idea of that rating is left out. Counts are of every row, whatever the rating.
 *
 * @param {Record<string, unknown>} query the request's query parameters
 * @param {{ rows: { rating: string }[] }[]} areas each area with its rows
 */
export function filterPipeline(query, areas) {
  const rating = chosen(query.rating, ratingOrder)
  const shownAreas = areas
    .map((area) => ({
      ...area,
      rows: area.rows.filter(
        (row) => rating === undefined || row.rating === rating
      )
    }))
    .filter((area) => area.rows.length > 0)

  const count = (list) => list.reduce((sum, area) => sum + area.rows.length, 0)
  return {
    rating,
    areas: shownAreas,
    shown: count(shownAreas),
    total: count(areas)
  }
}
