import { describe, expect, test } from 'vitest'

import { filterAssessments, signalLevel, signalLevels } from './assess.js'
import { byHorizon, horizonRanker } from './horizons.js'
import { filterMissions } from './missions.js'
import { filterPipeline } from './pipeline.js'
import { chosen, firstOf, search } from './query.js'
import { filterTeams } from './teams.js'

const horizons = ['Now', 'Next', 'Later'].map((name, order) => ({
  key: name.toLowerCase(),
  order,
  data: { name }
}))

const idea = (id, data = {}) => ({
  key: `${String(id).padStart(2, '0')}-made-up`,
  data: {
    id,
    title: `Made-up idea ${id}`,
    proposition: `A made-up proposition ${id}`,
    horizon: 'Now',
    strategy: { primaryMission: 'M1', rationale: `A made-up reason ${id}` },
    value: { lenses: ['A lens'], valueChain: ['A step'] },
    ...data
  }
})

const numbers = (ideas) => ideas.map((each) => each.data.id)

describe('query parameters', () => {
  test('a repeated parameter takes its first value', () => {
    expect(firstOf(['a', 'b'])).toBe('a')
    expect(firstOf('a')).toBe('a')
    expect(firstOf(undefined)).toBeUndefined()
  })

  test('a choice is one of the keys given, or none', () => {
    expect(chosen('b', ['a', 'b'])).toBe('b')
    expect(chosen(['b', 'a'], ['a', 'b'])).toBe('b')
    expect(chosen('c', ['a', 'b'])).toBeUndefined()
    expect(chosen(['c', 'a'], ['a', 'b'])).toBeUndefined()
    expect(chosen('', ['a', 'b'])).toBeUndefined()
  })

  test('a search is cut to 100 characters, and is empty when not given', () => {
    expect(search('x'.repeat(150))).toHaveLength(100)
    expect(search(['first', 'second'])).toBe('first')
    expect(search(undefined)).toBe('')
    expect(search(' with spaces ')).toBe(' with spaces ')
  })
})

describe('horizon order', () => {
  const rank = horizonRanker(horizons)

  test('puts each horizon in order, with a move between two after the first of them', () => {
    const order = [
      'Later',
      'Next -> Later',
      'Now',
      'Next',
      'Now -> Next'
    ].toSorted((a, b) => rank(a) - rank(b))
    expect(order).toEqual([
      'Now',
      'Now -> Next',
      'Next',
      'Next -> Later',
      'Later'
    ])
  })

  test('puts a horizon it does not know after every one it does', () => {
    for (const unknown of [
      'Someday',
      'Now -> Later',
      'Later -> Now',
      'Now -> Next -> Later'
    ]) {
      expect(rank(unknown)).toBeGreaterThan(rank('Later'))
    }
  })

  test('keeps the order of ideas with the same horizon', () => {
    const ideas = [
      idea(3, { horizon: 'Next' }),
      idea(1),
      idea(2, { horizon: 'Next' }),
      idea(4)
    ]
    expect(
      numbers(byHorizon(ideas, rank, (each) => each.data.horizon))
    ).toEqual([1, 4, 3, 2])
  })
})

describe('/assess', () => {
  const calls = ['do-first', 'learn-first', 'later'].map((key) => ({
    key,
    data: { name: key.toUpperCase() }
  }))
  const assessment = (key, call) => ({
    key,
    data: {
      prize: 3,
      problem: 3,
      mechanism: 3,
      learnability: 3,
      leverage: 3,
      call
    }
  })
  const ideas = [
    idea(1, { title: 'Made-up Fields' }),
    idea(2, { title: 'Made-up rivers' }),
    idea(10, { title: 'Made-up fields again' })
  ]
  // In the content's order; idea 99 has no idea, so it is counted but not shown
  const assessments = [
    assessment('2', 'do-first'),
    assessment('1', 'learn-first'),
    assessment('10', 'do-first'),
    assessment('99', 'do-first')
  ]
  const content = { assessments, ideas, calls }
  const shown = (query) =>
    filterAssessments(query, content).rows.map(({ assessment: a }) => a.key)

  test('shows every assessment with an idea, in order, with no filter', () => {
    const view = filterAssessments({}, content)
    expect(view.rows.map(({ assessment: a }) => a.key)).toEqual([
      '2',
      '1',
      '10'
    ])
    expect(view.rows[0].idea.data.id).toBe(2)
    expect(view.call).toBeUndefined()
    expect(view.q).toBe('')
  })

  test('shows one portfolio call', () => {
    expect(shown({ call: 'do-first' })).toEqual(['2', '10'])
    expect(shown({ call: 'later' })).toEqual([])
  })

  test('ignores an unknown call, and takes the first of a repeated one', () => {
    expect(shown({ call: 'made-up' })).toEqual(['2', '1', '10'])
    expect(shown({ call: ['learn-first', 'do-first'] })).toEqual(['1'])
  })

  test('searches the title only, lower-cased and not trimmed, with the call', () => {
    expect(shown({ q: 'FIELDS' })).toEqual(['1', '10'])
    expect(shown({ q: 'proposition' })).toEqual([])
    expect(shown({ q: ' fields' })).toEqual(['1', '10'])
    expect(shown({ q: 'fields ' })).toEqual(['10'])
    expect(shown({ q: 'fields', call: 'do-first' })).toEqual(['10'])
  })

  test('cuts a long search to 100 characters', () => {
    // A title of 100 characters is found by a search that goes on past them
    const title = 'm'.repeat(100)
    const long = { ...content, ideas: [idea(1, { title })] }
    const view = filterAssessments({ q: `${title} and more` }, long)
    expect(view.q).toBe(title)
    expect(view.rows.map(({ assessment: a }) => a.key)).toEqual(['1'])
  })

  test('counts every assessment on the call buttons, whatever the search', () => {
    const view = filterAssessments({ q: 'rivers', call: 'later' }, content)
    expect(view.total).toBe(4)
    expect(Object.fromEntries(view.counts)).toEqual({
      'do-first': 3,
      'learn-first': 1,
      later: 0
    })
  })

  test('reads each signal as high from 4, medium from 3, and low below', () => {
    expect([5, 4, 3.5, 3, 2.5, 1].map(signalLevel)).toEqual([
      'high',
      'high',
      'medium',
      'medium',
      'low',
      'low'
    ])
    expect(
      signalLevels({
        prize: 5,
        leverage: 2,
        problem: 4,
        mechanism: 4,
        learnability: 2
      })
    ).toEqual({ value: 'medium', evidence: 'high', learnability: 'low' })
  })
})

describe('/assess/missions', () => {
  const missions = [1, 2, 3].map((n) => ({
    key: `m${n}`,
    data: {
      code: `M${n}`,
      name: `Made-up mission ${n}`,
      prompt: 'A made-up prompt'
    }
  }))
  const ideas = [
    idea(1, { horizon: 'Later' }),
    idea(2, {
      horizon: 'Now -> Next',
      strategy: { primaryMission: 'M2', rationale: 'Because of hedgerows' }
    }),
    idea(3),
    // No value chain: counted against its mission, but never a candidate
    idea(4, { value: undefined }),
    // No mission at all
    idea(5, { strategy: undefined })
  ]
  const content = { ideas, missions, horizons }
  const groups = (query) =>
    filterMissions(query, content).groups.map((group) => [
      group.mission.key,
      numbers(group.ideas)
    ])

  test('groups the candidates by first mission, in horizon order, keeping empty groups', () => {
    expect(groups({})).toEqual([
      ['m1', [3, 1]],
      ['m2', [2]],
      ['m3', []]
    ])
    const view = filterMissions({}, content)
    expect(view.shown).toBe(3)
    expect(view.total).toBe(5)
    expect(view.mission).toBeUndefined()
  })

  test('shows one mission, by its key, without the other groups', () => {
    expect(groups({ mission: 'm2' })).toEqual([['m2', [2]]])
    expect(filterMissions({ mission: 'm2' }, content).mission).toBe('m2')
    expect(groups({ mission: 'm3' })).toEqual([])
  })

  test('ignores an unknown mission, and takes the first of a repeated one', () => {
    expect(groups({ mission: 'M2' })).toHaveLength(3)
    expect(groups({ mission: ['m2', 'm1'] })).toEqual([['m2', [2]]])
  })

  test('searches the title, proposition and rationale, trimmed and lower-cased', () => {
    expect(groups({ q: '  HEDGEROWS ' })).toEqual([
      ['m1', []],
      ['m2', [2]],
      ['m3', []]
    ])
    expect(groups({ q: 'proposition 3' })).toEqual([
      ['m1', [3]],
      ['m2', []],
      ['m3', []]
    ])
    expect(groups({ q: 'idea 1' })[0]).toEqual(['m1', [1]])
    // The title, proposition and rationale are searched as one text
    expect(groups({ q: 'idea 2 a made-up' })[1]).toEqual(['m2', [2]])
    expect(groups({ q: 'hedgerows', mission: 'm1' })).toEqual([])
  })

  test('cuts a long search to 100 characters', () => {
    expect(filterMissions({ q: 'x'.repeat(101) }, content).q).toHaveLength(100)
  })

  test('counts every idea first placed against each mission, whatever the view', () => {
    const view = filterMissions({ mission: 'm2', q: 'nothing' }, content)
    expect(Object.fromEntries(view.counts)).toEqual({ m1: 3, m2: 1, m3: 0 })
    expect(
      filterMissions({}, content).groups.map((group) => group.total)
    ).toEqual([3, 1, 0])
  })
})

describe('/assess/teams', () => {
  const teams = ['wayfinders', 'delivery-team', 'radical-team'].map((key) => ({
    key,
    data: { shortName: key }
  }))
  const fit = (key, lead) => ({ key, data: { lead, rationale: 'Made up' } })
  const ideas = [
    idea(1, { horizon: 'Next' }),
    idea(2, { title: 'Made-up hedges' }),
    idea(3, { horizon: 'Later' }),
    idea(29, { proposition: 'Made-up HEDGES too' })
  ]
  // In the content's order: idea 29 first; idea 98 has no idea
  const fits = [
    fit('29', 'wayfinders'),
    fit('1', 'wayfinders'),
    fit('2', 'wayfinders'),
    fit('3', 'radical-team'),
    fit('98', 'delivery-team')
  ]
  const assessments = [{ key: '1', data: { shape: 'A made-up probe' } }]
  const content = { fits, ideas, assessments, teams, horizons }
  const lanes = (query) =>
    filterTeams(query, content).lanes.map((lane) => [
      lane.team.key,
      lane.candidates.map(({ idea: each }) => each.data.id)
    ])

  test('puts each fit in its lead team’s lane, in horizon order, dropping empty lanes', () => {
    expect(lanes({})).toEqual([
      ['wayfinders', [29, 2, 1]],
      ['radical-team', [3]]
    ])
    const view = filterTeams({}, content)
    expect(view.shown).toBe(4)
    expect(view.total).toBe(5)
    expect(view.single).toBe(false)
    expect(view.lanes[0].candidates[2].assessment.data.shape).toBe(
      'A made-up probe'
    )
    expect(view.lanes[0].candidates[0].assessment).toBeUndefined()
  })

  test('shows one team, as a single lane', () => {
    expect(lanes({ team: 'radical-team' })).toEqual([['radical-team', [3]]])
    expect(filterTeams({ team: 'radical-team' }, content).single).toBe(true)
    expect(lanes({ team: 'delivery-team' })).toEqual([])
  })

  test('ignores an unknown team, and takes the first of a repeated one', () => {
    expect(lanes({ team: 'made-up' })).toHaveLength(2)
    expect(filterTeams({ team: 'made-up' }, content).single).toBe(false)
    expect(lanes({ team: ['radical-team', 'wayfinders'] })).toEqual([
      ['radical-team', [3]]
    ])
  })

  test('searches the title and proposition, lower-cased and not trimmed', () => {
    expect(lanes({ q: 'Hedges' })).toEqual([['wayfinders', [29, 2]]])
    expect(lanes({ q: ' hedges' })).toEqual([['wayfinders', [29, 2]]])
    // Not trimmed: no idea has two spaces after "hedges"
    expect(lanes({ q: 'hedges  ' })).toEqual([])
    // The title and the proposition are searched as one text
    expect(lanes({ q: 'hedges a made-up' })).toEqual([['wayfinders', [2]]])
    expect(lanes({ q: 'hedges', team: 'radical-team' })).toEqual([])
    expect(lanes({ q: 'made up' })).toEqual([])
  })

  test('cuts a long search to 100 characters', () => {
    expect(filterTeams({ q: 'x'.repeat(250) }, content).q).toHaveLength(100)
  })

  test('counts every fit on the team buttons, whatever the search', () => {
    const view = filterTeams({ q: 'nothing', team: 'wayfinders' }, content)
    expect(Object.fromEntries(view.counts)).toEqual({
      wayfinders: 3,
      'delivery-team': 1,
      'radical-team': 1
    })
  })
})

describe('filterPipeline', () => {
  const areas = [
    { key: 'one', rows: [{ rating: 'clear' }, { rating: 'check' }] },
    { key: 'two', rows: [{ rating: 'clear' }] }
  ]

  test('shows every area and row without a rating', () => {
    expect(filterPipeline({}, areas)).toEqual({
      rating: undefined,
      areas,
      shown: 3,
      total: 3
    })
  })

  test('keeps only rows of the rating, and areas that still have some', () => {
    const result = filterPipeline({ rating: 'check' }, areas)

    expect(result.rating).toBe('check')
    expect(result.areas).toEqual([{ key: 'one', rows: [{ rating: 'check' }] }])
    expect([result.shown, result.total]).toEqual([1, 3])
  })

  test('ignores an unknown rating, and takes the first of several', () => {
    expect(filterPipeline({ rating: 'made-up' }, areas).rating).toBeUndefined()
    expect(filterPipeline({ rating: ['clear', 'check'] }, areas).shown).toBe(2)
  })
})
