import { assessHeader } from '#/server/common/helpers/assess-header.js'
import { filterTeams } from '#/server/common/helpers/filters/teams.js'
import { siteContext } from '#/server/common/helpers/site.js'

/** What /assess/teams reads, with the shared parts (spec 003 research R2). */
export const teamsQuery = {
  path: '/assess/teams',
  items: ['page/assess-navigation'],
  kinds: [
    'deliveryTeamFit',
    'deliveryTeam',
    'originalExperiment',
    'assessment',
    'horizon'
  ]
}

const pad = (number) => String(number).padStart(2, '0')

/** Lists that go together, by position. */
function zip(lists, what) {
  const [first, ...rest] = Object.values(lists)
  if (rest.some((list) => list.length !== first.length)) {
    throw new Error(`The teams page's ${what} lists are not the same length`)
  }
  return first.map((_value, index) =>
    Object.fromEntries(
      Object.entries(lists).map(([name, list]) => [name, list[index]])
    )
  )
}

/** The /assess/teams page's context, from content read with `withSite(teamsQuery)` and its query. */
export function teamsView(content, query) {
  const site = siteContext(content)
  const { text } = content.page.data
  const teams = content.kinds.deliveryTeam
  const teamByKey = new Map(teams.map((team) => [team.key, team]))
  const view = filterTeams(query, {
    fits: content.kinds.deliveryTeamFit,
    ideas: content.kinds.originalExperiment,
    assessments: content.kinds.assessment,
    teams,
    horizons: content.kinds.horizon
  })

  const shortName = (key) => {
    const team = teamByKey.get(key)
    if (!team) {
      throw new Error(`A team fit names a missing team: ${key}`)
    }
    return team.data.shortName
  }

  return {
    site,
    meta: { title: text.pageTitle, description: text.pageDescription },
    pageClass: 'team-assess-page',
    header: assessHeader(
      content.items['page/assess-navigation'],
      '/assess/teams'
    ),
    mainModule: 'filters',
    text,
    team: view.team,
    q: view.q,
    shown: view.shown,
    total: view.total,
    single: view.single,
    profiles: teams.map((team, index) => ({
      key: team.key,
      number: pad(index + 1),
      ...team.data
    })),
    filters: teams.map((team) => ({
      key: team.key,
      name: team.data.shortName,
      count: view.counts.get(team.key),
      active: team.key === view.team
    })),
    lanes: view.lanes.map((lane) => ({
      key: lane.team.key,
      name: lane.team.data.shortName,
      title: lane.team.data.title,
      count: pad(lane.candidates.length),
      tickets: lane.candidates.map(({ fit, idea, assessment }) => ({
        number: idea.data.id,
        slug: idea.key,
        title: idea.data.title,
        horizon: idea.data.horizon,
        rationale: fit.data.rationale,
        firstTest: assessment && {
          shape: assessment.data.shape,
          duration: assessment.data.duration
        },
        alsoFits: (fit.data.alsoFits ?? []).map(shortName)
      }))
    })),
    conversation: zip(
      {
        number: text.conversationNumbers,
        question: text.conversationQuestions,
        detail: text.conversationDetails
      },
      'conversation'
    )
  }
}
