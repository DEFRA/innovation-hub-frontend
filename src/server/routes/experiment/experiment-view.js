import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { ideaNumber } from '#/config/nunjucks/filters/idea-number.js'
import { plainText } from '#/server/common/helpers/plain-text.js'
import {
  diagramPages,
  diagramsOf
} from '#/server/common/helpers/diagram-pages.js'
import { siteContext } from '#/server/common/helpers/site.js'
import { exampleOf } from './example.js'

/** What an experiment's page reads, with the shared parts (spec 003 research R2). */
export function experimentQuery(slug) {
  return {
    path: `/experiment/${slug}`,
    items: [
      'page/experiment-page',
      ...diagramPages.map((key) => `page/${key}`)
    ],
    kinds: [
      'experiment',
      'makeOrBreak',
      'priorityOutcomeMap',
      'priorityOutcome',
      'originalExperiment'
    ]
  }
}

// The copy that names each domain an experiment's benefits are tagged with
const whereTagText = {
  farming: 'whereTagFarming',
  waste: 'whereTagWaste',
  trade: 'whereTagTrade'
}

// The parts of "How to test it", in order, each with the name of its heading in the page's copy
const exploreParts = [
  ['hypothesis', 'hypothesisHeading'],
  ['howItCouldWork', 'howItCouldWorkHeading'],
  ['aiRole', 'aiOpportunityHeading'],
  ['stillToLearn', 'stillToLearnHeading'],
  ['caution', 'cautionHeading']
]

/** An item of a kind keyed by idea number, such as make-or-break, if the idea has one. */
export const byIdea = (items, id) => items.find(({ key }) => key === String(id))

/**
 * An idea elsewhere in the pack: linked when it has a page, and new when it has no number yet.
 */
function connection({ idea, title }, experiments, text) {
  if (idea === undefined) {
    return { number: text.newIdeaLabel, title, soon: true }
  }
  const linked = experiments.find(({ data }) => data.id === idea)
  return {
    number: ideaNumber(idea),
    title,
    ...(linked && { href: `/experiment/${linked.key}` })
  }
}

/** The priority outcomes an idea contributes to, strongest first, each with what it means. */
export function priorityOutcomes(id, content) {
  const map = byIdea(content.kinds.priorityOutcomeMap, id)
  if (!map) return []
  const outcomes = new Map(
    content.kinds.priorityOutcome.map(({ data }) => [data.name, data.text])
  )
  return map.data.outcomes.map((name) => {
    if (!outcomes.has(name)) {
      throw new Error(`Idea ${id} names a missing priority outcome: ${name}`)
    }
    return { name, text: outcomes.get(name) }
  })
}

/** The benefits' "Where" tags: one for each domain it names, or else its words as they are. */
function whereTags({ where, whereTags: tags }, text) {
  if (tags) return tags.map((tag) => text[whereTagText[tag]])
  return where ? [where] : []
}

/** The common questions, each group numbered and counted. */
function questionsOf(questions, text) {
  if (!questions) return undefined
  const counted = (count) =>
    fillPlaceholders(
      count === 1 ? text.passportGroupCountOne : text.passportGroupCountMany,
      { questionCount: count }
    )
  return {
    ...questions,
    countLine: fillPlaceholders(text.passportCountLine, {
      topicCount: questions.groups.length,
      questionCount: questions.groups.reduce(
        (sum, group) => sum + group.questions.length,
        0
      )
    }),
    groups: questions.groups.map((group, index) => ({
      ...group,
      number: ideaNumber(index + 1),
      count: counted(group.questions.length)
    }))
  }
}

/** The smallest experiment, its steps' closing paragraphs run together under the cards, as today. */
function smallestOf({ steps, ...smallest }) {
  return {
    ...smallest,
    steps: steps && { ...steps, condition: steps.condition?.join(' ') }
  }
}

const neighbour = (item) => item && { slug: item.key, title: item.data.title }

/**
 * An experiment's page, from content read with `withSite(experimentQuery(slug))`. Its sections and
 * their headings follow the experiment's own fields (research R4).
 */
export function experimentView(content) {
  const site = siteContext(content)
  const { key, data, media } = content.page
  const text = content.items['page/experiment-page'].data.text
  const area = content.kinds.area.find(({ key }) => key === data.area)
  // A card's preview may not be placed yet: it has no area, and no number, until review
  const unplaced = content.preview && data.area === null
  if (!area && !unplaced) {
    throw new Error(`Experiment ${key} belongs to a missing area: ${data.area}`)
  }

  const experiments = content.kinds.experiment
  const siblings = area
    ? experiments.filter((item) => item.data.area === data.area)
    : []
  const index = siblings.findIndex((item) => item.key === key)
  const headings = data.headings ?? {}
  const heading = (name, fallback) => headings[name] ?? text[fallback]
  const number =
    data.id === null && content.preview
      ? text.newIdeaLabel
      : ideaNumber(data.id)
  const values = { experimentTitle: data.title, experimentNumber: number }
  const makeOrBreak = byIdea(content.kinds.makeOrBreak, data.id)
  const { connectedIdeas } = data

  return {
    site,
    meta: {
      title: fillPlaceholders(text.metaTitle, values),
      description: plainText(data.theIdea)
    },
    current: area?.key,
    pageClass: [
      'curated-detail',
      ...(area ? [`colour-wash-${area.data.colour}`] : []),
      ...(data.looks ?? []).map((look) => `look-${look}`)
    ].join(' '),
    text,
    // What the experiment's prose needs: its placeholders, its media, the words for videos and the
    // diagrams' words
    prose: {
      // The copy's year is the content's, not today's (research R9)
      values: {
        currentYear: new Date(content.version.contentDate).getUTCFullYear()
      },
      media,
      diagrams: diagramsOf(content),
      video: {
        silentLabel: text.silentVideoLabel,
        playText: text.videoPlayText,
        playLabel: text.videoPlayLabel,
        pauseText: text.videoPauseText,
        pauseLabel: text.videoPauseLabel,
        experimentTitle: data.title
      }
    },
    area: area && {
      key: area.key,
      name: area.data.name,
      colour: area.data.colour
    },
    experiment: {
      number,
      title: data.title,
      roleNote: data.roleNote,
      wild: data.role === 'wildcard',
      eyebrow: fillPlaceholders(text.eyebrow, values),
      illustration: {
        src: media[data.example.illustration],
        alt: fillPlaceholders(text.heroIllustrationTitle, values)
      },
      problem: { lead: data.problem[0], more: data.problem.slice(1) },
      evidence: data.evidence,
      idea: {
        lead: data.theIdea[0],
        more: data.theIdea.slice(1),
        cards: data.ideaCards
      },
      figure: data.figure && {
        ...data.figure,
        src: media[data.figure.media]
      },
      questions: questionsOf(data.questions, text),
      value: { ...data.value, tags: whereTags(data.value, text) },
      example: exampleOf(content.page, content, text),
      smallest: smallestOf(data.smallestExperiment),
      makeOrBreak: makeOrBreak?.data,
      connections: {
        inPack: connectedIdeas.inPack.map((idea) =>
          connection(idea, experiments, text)
        ),
        defraWork: connectedIdeas.defraWork,
        note: connectedIdeas.noteOnPage ? connectedIdeas.note : undefined
      },
      meta: data.meta,
      outcomes: priorityOutcomes(data.id, content),
      explore: exploreParts
        .filter(([part]) => data.explore[part])
        .map(([part, copy]) => ({
          heading: heading(part, copy),
          blocks: data.explore[part],
          caution: part === 'caution'
        }))
    },
    headings: {
      evidence: heading('evidence', 'evidenceHeading'),
      ideaNote: heading('ideaNote', 'ideaNoteLabel'),
      why: heading('why', 'whyLabel'),
      smallest: heading('smallest', 'smallestHeading')
    },
    previous: neighbour(siblings[index - 1]),
    next: neighbour(siblings[index + 1])
  }
}
