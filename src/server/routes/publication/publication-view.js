import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { ideaNumber } from '#/config/nunjucks/filters/idea-number.js'
import {
  diagramPages,
  diagramsOf
} from '#/server/common/helpers/diagram-pages.js'
import { siteContext } from '#/server/common/helpers/site.js'
import { toneClass } from '#/server/common/helpers/style-tokens.js'
import { originalOf } from '../experiment/example.js'
import { byIdea, priorityOutcomes } from '../experiment/experiment-view.js'

/** What the publication reads, with the shared parts (spec 003 research R2). */
export const publicationQuery = {
  path: '/publication',
  items: ['page/publication', ...diagramPages.map((key) => `page/${key}`)],
  kinds: [
    'experiment',
    'originalExperiment',
    'makeOrBreak',
    'priorityOutcomeMap',
    'priorityOutcome'
  ]
}

// The domains an original experiment's example can be written for, in order, each with the name
// of its label in the publication's copy
const domains = [
  ['farming', 'exampleDomainFarming'],
  ['wce', 'exampleDomainWaste'],
  ['trade', 'exampleDomainTrade']
]

// The headings an experiment's own print headings can replace, each with its name in the copy
const headingCopy = {
  why: 'whyLabel',
  howItCouldWork: 'howItCouldWorkHeading',
  stillToLearn: 'stillToLearnHeading',
  caution: 'cautionHeading',
  smallest: 'smallestHeading'
}

// The line each style of card prints as, by its name in the copy
const cardLineCopy = {
  phases: 'phaseLine',
  aims: 'missionLine',
  parts: 'partLine'
}

/** Prose as print shows it: without the videos, breaks and diagrams placed among it. */
const printable = (blocks) =>
  blocks?.filter(({ type }) => !['video', 'break', 'diagram'].includes(type))

const paragraphOf = (text) => ({ type: 'paragraph', content: [{ text }] })

/** The first block of prose, which print shows as its lead: always a paragraph. */
function leadOf(blocks, name) {
  const [lead] = blocks
  if (lead?.type !== 'paragraph') {
    throw new Error(`${name} must start with a paragraph`)
  }
  return lead
}

/** Cards as print shows them: a paragraph each, numbered by its ordinal word where it says so. */
function cardParagraphs(cards, style, text) {
  return cards.map(({ heading, body }, index) => {
    const ordinal = text.ordinalWords[index]
    if (!ordinal) {
      throw new Error(
        `The publication has no ordinal word for card ${index + 1}`
      )
    }
    return paragraphOf(
      fillPlaceholders(text[cardLineCopy[style]], { ordinal, heading, body })
    )
  })
}

/** The smallest experiment's detail: its prose, or its steps written out as paragraphs. */
function smallestDetail({ detail, steps }, text) {
  if (!steps) return printable(detail)
  return [
    ...(steps.intro ?? []).map(paragraphOf),
    ...cardParagraphs(steps.cards, 'phases', text),
    ...(steps.condition ?? []).map(paragraphOf)
  ]
}

/**
 * The example's parts, from where its page takes them (its `exampleStyle`, research R4): each
 * with its label, prose and the media that prose names, and what it would achieve.
 */
function exampleParts(experiment, content, text) {
  const { id, exampleStyle: style, example } = experiment.data
  const variants = example.variants ?? []

  if (style === 'original') {
    const original = originalOf(content, id)
    return [{ blocks: printable(original.data.example), media: original.media }]
  }
  if (style === 'domains') {
    const original = originalOf(content, id)
    const { expressions } = original.data.domainExpressions
    return domains
      .filter(([key]) => expressions[key])
      .map(([key, copy]) => ({
        label: text[copy],
        blocks: printable(expressions[key].example),
        media: original.media,
        value: expressions[key].domainValue
      }))
  }
  if (style === 'canvas-farming') {
    return (variants.length > 0 ? variants : [undefined]).map((variant) => {
      const original = originalOf(content, variant?.id ?? id)
      const farming = original.data.domainExpressions?.expressions.farming
      if (!farming) {
        throw new Error(
          `Original experiment ${original.data.id} has no farming example`
        )
      }
      return {
        label: variant?.label,
        blocks: printable(farming.example),
        media: original.media,
        value: farming.domainValue
      }
    })
  }
  if (variants.length > 0) {
    return variants.map((variant) => ({
      label: variant.label,
      blocks: printable(variant.scene),
      media: experiment.media
    }))
  }
  return [{ blocks: printable(example.scene), media: experiment.media }]
}

/** An experiment's two sheets: the idea on its area's colour, then how it would be tested. */
function experimentSheets(experiment, content, text) {
  const { data, media } = experiment
  const number = ideaNumber(data.id)
  const values = { experimentNumber: number, experimentTitle: data.title }
  const headings = Object.fromEntries(
    Object.entries(headingCopy).map(([name, copy]) => [
      name,
      data.printHeadings?.[name] ?? text[copy]
    ])
  )
  const { connectedIdeas, explore, smallestExperiment } = data

  return {
    id: data.id,
    number,
    title: data.title,
    roleNote: data.roleNote,
    wild: data.role === 'wildcard',
    eyebrow: fillPlaceholders(text.experimentEyebrow, values),
    continuedEyebrow: fillPlaceholders(text.experimentContinuedEyebrow, values),
    illustration: {
      src: media[data.example.illustration],
      alt: fillPlaceholders(text.illustrationTitle, values),
      // Alternate sides, as today
      right: data.id % 2 === 0
    },
    standalone: data.meta.standalone,
    standaloneNote: data.meta.standaloneNote,
    outcomes: priorityOutcomes(data.id, content),
    idea: {
      lead: leadOf(data.theIdea, `Experiment ${data.id}'s idea`),
      notes: [
        ...data.theIdea.slice(1),
        ...(data.ideaCards
          ? cardParagraphs(data.ideaCards.cards, data.ideaCards.style, text)
          : [])
      ]
    },
    hypothesis: printable(explore.hypothesis),
    // The drawing its example is built round, or the diagram above it
    diagram: data.example.drawing ?? data.example.diagramAbove,
    problem: {
      lead: leadOf(data.problem, `Experiment ${data.id}'s problem`),
      more: data.problem.slice(1)
    },
    evidence: {
      ...data.evidence,
      narrative: printable(data.evidence.narrative)
    },
    value: data.value,
    headings,
    howItCouldWork: printable(explore.howItCouldWork),
    aiRole: printable(explore.aiRole),
    example: exampleParts(experiment, content, text),
    smallest: {
      first: smallestExperiment.first,
      detail: smallestDetail(smallestExperiment, text)
    },
    makeOrBreak: byIdea(content.kinds.makeOrBreak, data.id)?.data,
    stillToLearn: printable(explore.stillToLearn),
    caution: printable(explore.caution),
    connections: {
      inPack: connectedIdeas.inPack.map(({ idea, title }) => ({
        number: idea === undefined ? text.connectionNewLabel : ideaNumber(idea),
        title
      })),
      defraWork: connectedIdeas.defraWork,
      note: connectedIdeas.note
    },
    media
  }
}

/**
 * The experiments an area prints, in the order it shows them: a themed area's by its groups, and
 * any other's by number. Entries with no page are left out.
 */
function experimentsOf(area, experiments) {
  if (area.data.template !== 'themes') {
    return experiments
      .filter(({ data }) => data.area === area.key)
      .sort((a, b) => a.data.id - b.data.id)
  }
  const byId = new Map(experiments.map((item) => [item.data.id, item]))
  return area.data.groups
    .flatMap(({ entries }) => entries)
    .filter(({ idea }) => byId.has(idea))
    .map(({ idea }) => byId.get(idea))
}

/** A themed area's group as its opener lists it: each entry numbered, or new. */
function groupOf(group, text) {
  return {
    name: group.name,
    note: group.note,
    entries: group.entries.map(({ idea, title, line }) => ({
      number: idea === undefined ? text.newIdeaNumber : ideaNumber(idea),
      title,
      line,
      soon: idea === undefined
    }))
  }
}

/** The printable pack's areas, in the pack's order, each experiment printed once. */
function areasOf(content, site, text) {
  const areas = new Map(content.kinds.area.map((item) => [item.key, item]))
  const printed = new Set()

  return site.navigation.map(({ key }) => {
    const area = areas.get(key)
    const listed = experimentsOf(area, content.kinds.experiment)
    const experiments = listed.filter(({ key: slug }) => {
      if (printed.has(slug)) return false
      printed.add(slug)
      return true
    })
    const [first, ...later] = (area.data.groups ?? []).map((group) =>
      groupOf(group, text)
    )

    return {
      key,
      number: area.data.number,
      name: area.data.name,
      tone: toneClass(area.data.colour),
      eyebrow: area.data.eyebrow,
      standfirst: area.data.standfirst,
      continuedEyebrow: fillPlaceholders(text.areaContinuedEyebrow, {
        areaName: area.data.name
      }),
      // A themed area opens with its first group, and continues with the rest
      themed: area.data.template === 'themes',
      firstGroup: first,
      laterGroups: later,
      cards: listed.map(({ data }) => ({
        number: ideaNumber(data.id),
        title: data.title,
        note: data.roleNote
      })),
      experiments: experiments.map((experiment) =>
        experimentSheets(experiment, content, text)
      )
    }
  })
}

/**
 * The printable pack, from content read with `withSite(publicationQuery)`: the cover, the
 * introduction, each area and its experiments, and the back cover. `?area=` names one area to
 * show without the cover, introduction and back cover; any other value shows the whole pack.
 * Every sheet is in the page, those not shown `hidden`, so the toolbar can change the choice in
 * place.
 */
export function publicationView(content, query = {}) {
  const site = siteContext(content)
  const text = content.items['page/publication'].data.text
  const landing = content.items['pack/pack'].data.landing
  // The cover's month and the copy's year are the content's, not today's (research R9)
  const date = new Date(content.version.contentDate)
  const areas = areasOf(content, site, text)
  const chosen = areas.find(({ key }) => key === query.area)?.key
  const total = areas.reduce((sum, area) => sum + area.experiments.length, 0)
  const countText = (count) =>
    fillPlaceholders(text.pageCount, { experimentCount: count })

  return {
    site,
    meta: { title: text.metaTitle, description: text.metaDescription },
    mainClass: 'pub',
    mainModule: 'publication-toolbar',
    text,
    landing,
    prose: {
      values: { currentYear: date.getUTCFullYear() },
      diagrams: diagramsOf(content)
    },
    toolbar: {
      scopes: [
        {
          text: text.scopeWholePack,
          value: '',
          pressed: !chosen,
          countText: countText(total)
        },
        ...areas.map((area) => ({
          text: fillPlaceholders(text.scopeAreaButton, {
            areaNumber: area.number,
            areaName: area.name
          }),
          value: area.key,
          pressed: area.key === chosen,
          countText: countText(area.experiments.length)
        }))
      ],
      countText: countText(
        chosen
          ? areas.find(({ key }) => key === chosen).experiments.length
          : total
      )
    },
    chosen,
    cover: {
      eyebrow: fillPlaceholders(text.coverEyebrow, {
        monthName: text.monthNames[date.getUTCMonth()],
        year: date.getUTCFullYear()
      }),
      firstArea: ideaNumber(1),
      lastArea: ideaNumber(areas.length),
      note: fillPlaceholders(text.coverNote, {
        areaCount: areas.length,
        experimentCount: total
      })
    },
    areas
  }
}
