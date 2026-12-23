import { load } from 'cheerio'

import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { madeUpDiagramPages } from '#/test-helpers/content-view.js'

const draw = (name, pages = madeUpDiagramPages) =>
  load(
    nunjucksEnvironment.renderString(
      '{% from "diagrams/macro.njk" import appDiagram %}{{ appDiagram({ name: name, pages: pages }) }}',
      { name, pages }
    )
  )

const texts = ($, selector) =>
  $(selector)
    .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
    .get()

describe('the diagrams', () => {
  test('fail for a name the site does not draw', () => {
    expect(() => draw('made-up')).toThrow('No diagram is called made-up')
  })

  test('fail when a list is shorter than the diagram has places for', () => {
    const pages = structuredClone(madeUpDiagramPages)
    pages['diagram-evidence-stack'].text.graphEntityLabels.pop()

    expect(() => draw('evidence-stack', pages)).toThrow()
  })

  describe('the evidence stack', () => {
    test('stacks the foundation, the graph, the capability and the answers', () => {
      const $ = draw('evidence-stack')

      expect($('figure').attr('class')).toBe('evidence-stack-diagram')
      expect(texts($, '.eyebrow')).toEqual([
        'From made-up foundation to answers'
      ])
      expect(
        $('.evidence-stack > *')
          .map((_i, el) => $(el).attr('class'))
          .get()
      ).toEqual([
        'evidence-stack-layer is-foundation',
        'evidence-stack-join',
        'evidence-stack-layer is-graph',
        'evidence-stack-join',
        'evidence-stack-layer is-capability',
        'evidence-stack-join',
        'evidence-stack-branches'
      ])
      expect($('.is-foundation').attr('aria-label')).toBe('Made-up foundation')
      expect(texts($, '.evidence-stack-sources li')).toHaveLength(4)
      expect($('.evidence-stack-join').attr('aria-hidden')).toBe('true')
      expect(texts($, '.evidence-stack-prompt')).toEqual(['What is made up?'])
    })

    test('draws the graph’s entities in order, sized and coloured, under its title', () => {
      const $ = draw('evidence-stack')
      const svg = $('svg.evidence-stack-entities')

      expect(svg.attr('role')).toBe('img')
      expect(svg.attr('aria-labelledby')).toBe('evidence-stack-graph-title')
      expect($('#evidence-stack-graph-title').text()).toBe(
        'Made-up entities, connected'
      )
      expect(texts($, 'svg text')).toEqual(
        madeUpDiagramPages['diagram-evidence-stack'].text.graphEntityLabels
      )
      expect(
        $('rect.evidence-stack-chip')
          .slice(0, 2)
          .map((_i, el) => [
            [$(el).attr('x'), $(el).attr('width'), $(el).attr('fill')]
          ])
          .get()
      ).toEqual([
        ['45', '50', 'var(--offwhite)'],
        ['143', '74', 'var(--yellow)']
      ])
      expect($('svg text').first().attr('y')).toBe('32')
      expect($('[marker-end="url(#stack-arrow)"]')).toHaveLength(4)
    })

    test('pairs each question with its answer', () => {
      const $ = draw('evidence-stack')

      expect(texts($, '.evidence-stack-branch')).toEqual([
        'Made-up question 1 Made-up answer 1',
        'Made-up question 2 Made-up answer 2',
        'Made-up question 3 Made-up answer 3'
      ])
      expect($('.evidence-stack-branches').attr('aria-label')).toBe(
        'Made-up questions and answers'
      )
    })
  })

  test('the inquiry stack gives each question its horizon', () => {
    const $ = draw('inquiry-stack')

    expect($('figure').attr('class')).toBe(
      'evidence-stack-diagram inquiry-stack-diagram'
    )
    expect($('.is-inquiry-core').attr('aria-label')).toBe('Made-up engine')
    expect(texts($, '.inquiry-stack-dimensions li')).toHaveLength(6)
    expect($('.evidence-stack-branches').attr('class')).toBe(
      'evidence-stack-branches inquiry-stack-branches'
    )
    expect(texts($, '.evidence-stack-branch').at(-1)).toBe(
      'Made-up question 4 Made-up horizon 4 Made-up answer 4'
    )
  })

  test.each([
    ['assembly-line-api', 'API', 2],
    ['assembly-line-ui', 'UI', 1]
  ])('the %s line has its own words and step names', (name, line, checks) => {
    const $ = draw(name)

    expect(texts($, '.eyebrow')).toEqual([`A made-up ${line} line`])
    expect(
      $('[role=group]')
        .map((_i, el) => $(el).attr('aria-label'))
        .get()
    ).toEqual([1, 2, 3, 4, 5].map((step) => `Made-up ${line} step ${step}`))
    expect(texts($, '.evidence-stack-kicker')).toEqual([
      'Made-up step 1',
      'Made-up step 2',
      'Made-up step 3',
      'Made-up step 4',
      'Made-up step 5'
    ])
    expect(texts($, '.is-capability li')).toHaveLength(checks)
    expect(texts($, '.evidence-stack-answer')).toEqual(
      [1, 2, 3].map((answer) => `Made-up ${line} answer ${answer}`)
    )
  })

  test('know before you build places each node’s label, and its note when it has one', () => {
    const $ = draw('know-before-you-build')
    const svg = $('svg')

    expect(svg.attr('aria-labelledby')).toBe(
      'capability-guide-title capability-guide-desc'
    )
    expect($('#capability-guide-desc').text()).toBe(
      'Made-up sources feed made-up guides.'
    )
    expect($('rect.guide-node')).toHaveLength(8)
    expect(texts($, 'text.guide-note')).toEqual([
      'Made-up note 1',
      'Made-up note 2',
      'Made-up note 3',
      'Made-up note 4',
      'Made-up places'
    ])
    const [source, , guide] = $('g > text:not(.guide-note)').toArray()
    expect([$(source).attr('x'), $(source).attr('y')]).toEqual(['195', '52'])
    expect([$(guide).attr('x'), $(guide).attr('y')]).toEqual(['195', '148'])
    expect(texts($, 'figcaption')).toEqual(['A made-up caption.'])
  })

  test('prevent and reconcile sets today beside tomorrow, with its panel as prose', () => {
    const $ = draw('prevent-reconcile')

    expect($('figure').attr('aria-labelledby')).toBe('prevent-reconcile-title')
    expect(texts($, '.today-flow li')).toHaveLength(9)
    expect(
      $('.tomorrow-sequence .flow-step')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual(['flow-step', 'flow-step flagged-step'])
    expect(texts($, '.inconsistency-panel p')).toEqual(['A made-up panel.'])
    expect($('.inconsistency-panel li strong').text()).toBe(
      'A strong made-up signal'
    )
    expect(texts($, '.check-information')).toEqual([
      'Check the made-up information'
    ])
  })

  test('the prevent and reconcile shift pairs each from with its to', () => {
    const $ = draw('prevent-reconcile-shift')

    expect(texts($, '.effort-shift blockquote')).toEqual([
      'Made-up from 1 → Made-up to 1',
      'Made-up from 2 → Made-up to 2'
    ])
    expect($('blockquote span').attr('aria-hidden')).toBe('true')
  })

  test.each([
    [
      'proactive-funding',
      'Made-up today versus made-up tomorrow',
      ['current step', 8, 'proactive step', 5]
    ],
    [
      'living-land-shift',
      'Made-up reactive versus made-up living',
      ['reactive step', 6, 'living step', 6]
    ],
    [
      'know-before-team',
      'Made-up late versus made-up early',
      ['late step', 6, 'early step', 4]
    ]
  ])(
    'the %s shift sets two columns of steps side by side',
    (name, label, steps) => {
      const $ = draw(name)
      const [todayName, todayCount, nextName, nextCount] = steps

      expect($('figure.proactive-funding-shift').attr('aria-label')).toBe(label)
      expect($('.proactive-funding-flow').attr('role')).toBe('list')
      const columns = $('.proactive-flow-column[role=listitem]').toArray()
      expect(columns).toHaveLength(2)
      expect(texts($, $(columns[0]).find('> p'))).toEqual(['Made-up today'])
      expect(texts($, $(columns[0]).find('li'))).toEqual(
        Array.from(
          { length: todayCount },
          (_, i) => `Made-up ${todayName} ${i + 1}`
        )
      )
      expect(texts($, $(columns[1]).find('li'))).toEqual(
        Array.from(
          { length: nextCount },
          (_, i) => `Made-up ${nextName} ${i + 1}`
        )
      )
    }
  )

  test('only proactive funding has a note after its columns', () => {
    expect(
      texts(draw('proactive-funding'), '.proactive-funding-note p')
    ).toEqual(['A made-up lead.', 'A made-up body.'])
    expect(draw('living-land-shift')('.proactive-funding-note')).toHaveLength(0)
  })

  test('are drawn where prose names them', () => {
    const $ = load(
      nunjucksEnvironment.renderString(
        '{% from "prose/macro.njk" import appProse %}{{ appProse({ blocks: blocks, diagrams: pages }) }}',
        {
          blocks: [
            { type: 'paragraph', content: [{ text: 'Before.' }] },
            { type: 'diagram', name: 'prevent-reconcile-shift' }
          ],
          pages: madeUpDiagramPages
        }
      )
    )

    expect($('p').first().text()).toBe('Before.')
    expect($('.effort-shift')).toHaveLength(1)
  })
})
