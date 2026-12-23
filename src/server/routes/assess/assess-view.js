import { assessHeader } from '#/server/common/helpers/assess-header.js'
import {
  filterAssessments,
  signalLevels
} from '#/server/common/helpers/filters/assess.js'
import { siteContext } from '#/server/common/helpers/site.js'

/** What /assess reads, with the shared parts (spec 003 research R2). */
export const assessQuery = {
  path: '/assess',
  items: ['page/assess-navigation'],
  kinds: ['assessment', 'originalExperiment', 'portfolioCall']
}

// The method's three signals, coloured as today
const methodColours = ['yellow', 'cyan', 'pink']

// The page's links to the other views of the candidates, in order
const viewLinks = [
  '/assess/teams',
  '/assess/missions',
  '/assess/themes',
  '/assess/personas'
]

/** The name of the copy that says what a call suggests: callCopy and the call's key, as words. */
const callCopyName = (key) =>
  `callCopy${key
    .split('-')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join('')}`

/** Lists that go together, by position: the method's signals, the labels and the gates. */
function zip(lists, what) {
  const [first, ...rest] = Object.values(lists)
  if (rest.some((list) => list.length !== first.length)) {
    throw new Error(`The assess page's ${what} lists are not the same length`)
  }
  return first.map((_value, index) =>
    Object.fromEntries(
      Object.entries(lists).map(([name, list]) => [name, list[index]])
    )
  )
}

/** The /assess page's context, from content read with `withSite(assessQuery)` and its query. */
export function assessView(content, query) {
  const site = siteContext(content)
  const { text } = content.page.data
  const calls = content.kinds.portfolioCall
  const view = filterAssessments(query, {
    assessments: content.kinds.assessment,
    ideas: content.kinds.originalExperiment,
    calls
  })

  const callByKey = new Map(
    calls.map((call) => {
      const copy = text[callCopyName(call.key)]
      if (copy === undefined) {
        throw new Error(`The assess page has no copy for the call ${call.key}`)
      }
      return [call.key, { key: call.key, name: call.data.name, copy }]
    })
  )

  const contextCalls = zip(
    {
      label: text.contextCallLabels,
      heading: text.contextCallHeadings,
      detail: text.contextCallDetails
    },
    'label'
  )
  if (contextCalls.length > calls.length) {
    throw new Error('The assess page describes more calls than there are')
  }

  return {
    site,
    meta: { title: text.pageTitle, description: text.pageDescription },
    pageClass: 'assess-page',
    header: assessHeader(content.items['page/assess-navigation']),
    mainModule: 'filters',
    text,
    method: zip(
      {
        number: text.methodNumbers,
        title: text.methodTitles,
        question: text.methodQuestions,
        detail: text.methodDetails
      },
      'method'
    ).map((signal, index) => ({ ...signal, colour: methodColours[index] })),
    contextCalls: contextCalls.map((call, index) => ({
      ...call,
      key: calls[index].key
    })),
    viewLinks: zip(
      { href: viewLinks, text: text.boardViewLinkTexts },
      'view link'
    ),
    gates: zip({ name: text.gateNames, meaning: text.gateMeanings }, 'gate'),
    call: view.call,
    q: view.q,
    total: view.total,
    calls: calls.map((call) => ({
      ...callByKey.get(call.key),
      count: view.counts.get(call.key),
      active: call.key === view.call
    })),
    rows: view.rows.map(({ assessment, idea }) => ({
      number: idea.data.id,
      slug: idea.key,
      title: idea.data.title,
      horizon: idea.data.horizon,
      proposition: idea.data.proposition,
      call: callByKey.get(assessment.data.call),
      levels: signalLevels(assessment.data),
      scores: assessment.data
    }))
  }
}
