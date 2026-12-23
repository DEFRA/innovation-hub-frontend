import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import {
  filterPipeline,
  ratingOrder
} from '#/server/common/helpers/filters/pipeline.js'
import { ideaLookup, liveIdeas } from '#/server/common/helpers/ideas.js'
import { siteContext } from '#/server/common/helpers/site.js'
import { toneClass } from '#/server/common/helpers/style-tokens.js'

/** What the page reads, with the shared parts (spec 003 research R2). */
export const pipelineCheckQuery = {
  path: '/how-we-got-here/pipeline-check',
  items: ['investment/investment', 'pipelineCheck/pipeline-check'],
  kinds: [
    'pipelineNote',
    'pipelineInitiative',
    'canvas',
    'setAside',
    'experiment',
    'originalExperiment'
  ]
}

// A row's related work, by how it relates, in this order
const relationOrder = ['related', 'depends', 'route']

function find(map, key, what) {
  if (!map.has(key)) {
    throw new Error(`The pipeline check names a missing ${what}: ${key}`)
  }
  return map.get(key)
}

/** An idea's row: where it went, its rating, the closest work and everything related. */
function rowMaker(content, text, relations) {
  const idea = ideaLookup(content.kinds.experiment, {
    originals: content.kinds.originalExperiment,
    areas: content.kinds.area
  })
  const notes = new Map(
    content.kinds.pipelineNote.map((note) => [Number(note.key), note.data])
  )
  const initiatives = new Map(
    content.kinds.pipelineInitiative.map((item) => [item.key, item.data])
  )
  const setAside = new Map(
    content.kinds.setAside.map((item) => [Number(item.key), item.data])
  )
  const reasons = new Map(
    content.items['investment/investment'].data.setAsideReasons.map(
      (reason) => [reason.key, reason.name]
    )
  )
  const canvases = content.kinds.canvas

  return (id) => {
    const note = notes.get(id)
    const { title, href } = idea(id)
    const work = note.work.map((item) => ({
      relation: item.relation,
      ...find(initiatives, item.initiative, 'initiative')
    }))
    // Closest: the first similar work, else the first it would depend on. A route in is not overlap
    const closest =
      work.find((item) => item.relation === 'related') ??
      work.find((item) => item.relation === 'depends')
    const onCanvas = canvases.some((canvas) => canvas.data.ideas.includes(id))
    const group = canvases.find(
      (canvas) => canvas.data.ideas.length > 1 && canvas.data.ideas.includes(id)
    )

    return {
      id,
      title,
      href,
      aside: onCanvas
        ? undefined
        : (reasons.get(setAside.get(id)?.reason) ?? text.notPlacedReason),
      group: group && {
        name: group.data.name,
        toneClass: toneClass(group.data.colour)
      },
      rating: note.rating,
      closest: note.rating === 'clear' ? undefined : closest,
      more: closest ? work.length - 1 : 0,
      summary: note.summary,
      work: relationOrder
        .map((relation) => ({
          heading: find(relations, relation, 'relation'),
          items: work.filter((item) => item.relation === relation)
        }))
        .filter((group) => group.items.length > 0)
    }
  }
}

/** Each live idea with a note once, under the first area that lists it, in number order. */
function areasWithRows(content, rowFor) {
  const notes = new Set(
    content.kinds.pipelineNote.map((note) => Number(note.key))
  )
  const seen = new Set()
  return content.kinds.area
    .map((area) => {
      const ids = [
        ...content.kinds.experiment
          .filter((experiment) => experiment.data.area === area.key)
          .map((experiment) => experiment.data.id),
        ...(area.data.groups ?? []).flatMap((group) =>
          group.entries.map((entry) => entry.idea).filter(Number.isInteger)
        )
      ].filter((id) => notes.has(id) && !seen.has(id) && seen.add(id))
      return {
        number: area.data.number,
        name: area.data.name,
        rows: ids.sort((a, b) => a - b).map(rowFor)
      }
    })
    .filter((area) => area.rows.length > 0)
}

/** The page's context, from content read with `withSite(pipelineCheckQuery)`. */
export function pipelineCheckView(content, query) {
  const { text } = content.page.data
  const check = content.items['pipelineCheck/pipeline-check'].data
  const relations = new Map(Object.entries(check.relations))
  const ratings = check.ratings
  const notes = new Map(
    content.kinds.pipelineNote.map((note) => [Number(note.key), note.data])
  )
  const live = liveIdeas(content.kinds.area, content.kinds.experiment)
  const filtered = filterPipeline(
    query,
    areasWithRows(content, rowMaker(content, text, relations))
  )

  return {
    site: siteContext(content),
    meta: { title: text.metaTitle, description: text.metaDescription },
    pageClass: 'investment colour-wash-lavender',
    current: 'investment',
    text,
    ratings,
    summary: ratingOrder.map((rating) => ({
      rating,
      ...ratings[rating],
      count: live.filter((id) => notes.get(id)?.rating === rating).length
    })),
    sources: fillPlaceholders(text.sourcesText, {
      sources: check.sources.sources.join(text.sourcesJoin),
      caveat: check.sources.caveat
    }),
    options: [
      { label: text.filterAllLabel, value: '', on: !filtered.rating },
      ...ratingOrder.map((rating) => ({
        label: ratings[rating].label,
        value: rating,
        on: filtered.rating === rating
      }))
    ],
    ...filtered
  }
}
