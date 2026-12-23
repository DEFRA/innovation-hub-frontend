import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { ideaLookup, liveIdeas } from '#/server/common/helpers/ideas.js'
import { siteContext } from '#/server/common/helpers/site.js'
import {
  growClass,
  matrixClasses,
  stepsClass,
  toneClass
} from '#/server/common/helpers/style-tokens.js'

/** What the page reads, with the shared parts (spec 003 research R2). */
export const howWeGotHereQuery = {
  path: '/how-we-got-here',
  items: ['investment/investment'],
  kinds: [
    'priorityOutcome',
    'canvas',
    'scoredItem',
    'setAside',
    'experiment',
    'originalExperiment'
  ]
}

// The chapters this page tells, in the order the content lists them. Today's page hides chapter
// 07, the recommendations, until the working group agrees them, so it is not built here.
const builtChapters = [
  'why',
  'criteria',
  'screening',
  'set-aside',
  'scoring',
  'canvases'
]

// The middle of each scale: impact (S + E + R) runs 3 to 9, deliverability 1 to 3
const impactMidline = 6
const deliverabilityMidline = 2

// Where an idea the group moved sits: the middle of the half of the chart it was moved to
const movedPoint = {
  'fill-in': { deliverability: 3, impact: 4.5 },
  'not-now': { deliverability: 1, impact: 4.5 },
  'quick-win': { deliverability: 3, impact: 7.5 },
  'strategic-bet': { deliverability: 1, impact: 7.5 }
}

const impactOf = ({ s, e, r }) => s + e + r

/** The quadrant an item's scores put it in, or "on the line" when deliverability is the middle. */
function quadrantByScore(scores) {
  if (scores.d === deliverabilityMidline) {
    return 'on-the-line'
  }
  const high = impactOf(scores) > impactMidline
  const easy = scores.d > deliverabilityMidline
  if (high) {
    return easy ? 'quick-win' : 'strategic-bet'
  }
  return easy ? 'fill-in' : 'not-now'
}

function find(map, key, what) {
  if (!map.has(key)) {
    throw new Error(`How we got here names a missing ${what}: ${key}`)
  }
  return map.get(key)
}

/**
 * Each scored item as the chart and the canvases show it: its counter's number, colour and place,
 * fanned out from others on the same point, and the quadrant it landed in.
 */
function scoredItems(content, canvases, text, quadrants) {
  const placed = content.kinds.scoredItem.map((item) => {
    const { data } = item
    const canvas = find(canvases, data.canvas, 'canvas')
    const quadrant = data.placedBy?.quadrant ?? quadrantByScore(data.scores)
    const point = data.placedBy
      ? movedPoint[data.placedBy.quadrant]
      : { deliverability: data.scores.d, impact: impactOf(data.scores) }
    return {
      key: item.key,
      canvas: data.canvas,
      label: data.label,
      version: data.version,
      rowNote: data.rowNote,
      scores: data.scores,
      impact: impactOf(data.scores),
      moved: Boolean(data.placedBy),
      marker: data.marker ?? (data.ideas ?? canvas.data.ideas).join('+'),
      colour: canvas.data.colour,
      quadrant:
        quadrant === 'on-the-line'
          ? text.onTheLineLabel
          : find(quadrants, quadrant, 'quadrant').name,
      point
    }
  })

  // Counters on the same point sit side by side, centred on it
  const atPoint = Map.groupBy(
    placed,
    ({ point }) => `${point.deliverability}:${point.impact}`
  )
  return placed.map((item) => {
    const group = atPoint.get(
      `${item.point.deliverability}:${item.point.impact}`
    )
    const offset = group.indexOf(item) - (group.length - 1) / 2
    return {
      ...item,
      matrixClasses: matrixClasses({ ...item.point, offset }),
      scoresLabel: fillPlaceholders(text.scoresLabel, item.scores),
      description: fillPlaceholders(text.matrixItemDescription, {
        marker: item.marker,
        label: item.label,
        impact: item.impact,
        deliverability: item.scores.d,
        quadrant: item.quadrant
      })
    }
  })
}

/** Every idea as one bar: each set-aside reason, then the ideas kept. Widths count ideas. */
function splitBar(text, reasons, keptCount, ideaCount, scoredCount) {
  const segments = [
    ...reasons.map((reason) => ({
      label: reason.name,
      count: reason.items.length,
      kept: false
    })),
    { label: text.splitBarKeptLabel, count: keptCount, kept: true }
  ]
    .filter((segment) => segment.count > 0)
    .map((segment) => ({ ...segment, growClass: growClass(segment.count) }))

  return {
    segments,
    label: fillPlaceholders(text.splitBarLabel, {
      segments: segments
        .map((segment) =>
          fillPlaceholders(text.splitBarSegmentLabel, {
            reason: segment.label,
            count: segment.count
          })
        )
        .join(', '),
      ideaCount,
      keptCount,
      scoredCount
    })
  }
}

/** The page's context, from content read with `withSite(howWeGotHereQuery)`. */
export function howWeGotHereView(content) {
  const { text } = content.page.data
  const investment = content.items['investment/investment'].data
  const pack = content.items['pack/pack'].data
  const idea = ideaLookup(content.kinds.experiment, {
    originals: content.kinds.originalExperiment,
    areas: content.kinds.area
  })
  const canvasesByKey = new Map(
    content.kinds.canvas.map((canvas) => [canvas.key, canvas])
  )
  const quadrants = new Map(Object.entries(investment.quadrants))
  const scored = scoredItems(content, canvasesByKey, text, quadrants)

  const ideaCount = liveIdeas(
    content.kinds.area,
    content.kinds.experiment
  ).length
  const keptCount = content.kinds.canvas.flatMap(
    (canvas) => canvas.data.ideas
  ).length
  const setAside = content.kinds.setAside

  const chapters = investment.chapters.filter((chapter) =>
    builtChapters.includes(chapter.id)
  )

  const reasons = investment.setAsideReasons
    .map((reason) => ({
      ...reason,
      items: setAside
        .filter((item) => item.data.reason === reason.key)
        .map((item) => ({ idea: idea(Number(item.key)), note: item.data.note }))
    }))
    .filter((reason) => reason.items.length > 0)

  const funnel = [
    { value: ideaCount, href: '#set-aside' },
    { value: setAside.length, href: '#set-aside' },
    { value: scored.length, href: '#scoring' }
  ].map((step, index) => ({
    ...step,
    label: fillPlaceholders(text.funnelLabels[index], {
      shortlistedCount: keptCount
    })
  }))

  return {
    site: siteContext(content),
    meta: { title: text.metaTitle, description: text.metaDescription },
    pageClass: 'investment colour-wash-lavender',
    current: 'investment',
    text,
    prose: content.page.data.prose,
    values: {
      ideaCount,
      shortlistedCount: keptCount,
      workshopLabel: investment.status.workshopLabel
    },
    funnel,
    funnelClass: stepsClass(funnel.length),
    chapters: chapters.map((chapter, index) => ({
      ...chapter,
      next: chapters[index + 1]
    })),
    investment,
    outcomes: content.kinds.priorityOutcome.map((outcome) => outcome.data),
    splitBar: splitBar(text, reasons, keptCount, ideaCount, scored.length),
    keptCount,
    scoredCount: scored.length,
    reasons,
    canvases: content.kinds.canvas.map((canvas) => ({
      key: canvas.key,
      ...canvas.data,
      ideas: canvas.data.ideas.map(idea),
      toneClass: toneClass(canvas.data.colour),
      scored: scored.filter((item) => item.canvas === canvas.key)
    })),
    // The pack names its merged ideas only if it has any
    merged: (pack.merged ?? []).map((merge) => ({
      ...merge,
      into: idea(merge.into)
    })),
    scored,
    matrixLabel: fillPlaceholders(text.matrixLabel, {
      description: scored.map((item) => item.description).join(' ')
    }),
    quadrants: investment.quadrants
  }
}
