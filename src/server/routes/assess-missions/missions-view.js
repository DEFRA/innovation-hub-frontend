import { assessHeader } from '#/server/common/helpers/assess-header.js'
import { filterMissions } from '#/server/common/helpers/filters/missions.js'
import { siteContext } from '#/server/common/helpers/site.js'

/** What /assess/missions reads, with the shared parts (spec 003 research R2). */
export const missionsQuery = {
  path: '/assess/missions',
  items: ['page/assess-navigation'],
  kinds: ['originalExperiment', 'transformationMission', 'horizon']
}

const pad = (number) => String(number).padStart(2, '0')

/** A mission's number, from its code: M2 is 2. */
const numberOf = (mission) => mission.data.code.slice(1)

/** The /assess/missions page's context, from content read with `withSite(missionsQuery)` and its query. */
export function missionsView(content, query) {
  const site = siteContext(content)
  const { text } = content.page.data
  const missions = content.kinds.transformationMission
  const missionByCode = new Map(
    missions.map((mission) => [mission.data.code, mission])
  )
  const view = filterMissions(query, {
    ideas: content.kinds.originalExperiment,
    missions,
    horizons: content.kinds.horizon
  })

  const card = (idea) => {
    const second = idea.data.strategy.secondaryMission
    const also = second && missionByCode.get(second)
    if (second && !also) {
      throw new Error(`An idea names a missing mission: ${second}`)
    }
    return {
      number: idea.data.id,
      slug: idea.key,
      title: idea.data.title,
      horizon: idea.data.horizon,
      proposition: idea.data.proposition,
      valueChain: idea.data.value.valueChain,
      also: also && { number: numberOf(also), name: also.data.name }
    }
  }

  return {
    site,
    meta: { title: text.pageTitle, description: text.pageDescription },
    pageClass: 'mission-page',
    header: assessHeader(
      content.items['page/assess-navigation'],
      '/assess/missions'
    ),
    mainModule: 'filters',
    text,
    mission: view.mission,
    q: view.q,
    shown: view.shown,
    total: view.total,
    index: missions.map((mission) => ({
      key: mission.key,
      number: pad(numberOf(mission)),
      name: mission.data.name,
      count: pad(view.counts.get(mission.key)),
      active: mission.key === view.mission
    })),
    groups: view.groups.map((group) => ({
      key: group.mission.key,
      number: pad(numberOf(group.mission)),
      name: group.mission.data.name,
      prompt: group.mission.data.prompt,
      total: pad(group.total),
      cards: group.ideas.map(card)
    }))
  }
}
