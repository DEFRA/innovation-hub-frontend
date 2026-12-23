import { exampleOf } from './example.js'
import {
  madeUpExperimentView,
  madeUpFullExperiment as experiment,
  madeUpItem,
  madeUpProse
} from '#/test-helpers/content-view.js'

const text = {
  exampleIllustrationTitle: 'A made-up drawing of {{experimentTitle}}',
  openLinkedExperiment: 'Open made-up {{experimentNumber}}',
  domainTabFarming: 'Made-up farming',
  domainTabWaste: 'Made-up waste',
  domainTabTrade: 'Made-up trade'
}

const flow = {
  caption: 'A made-up flow',
  description: 'Made-up steps',
  steps: ['First', 'Then', 'Result'],
  stepDetails: ['One.', 'Two.', 'Three.']
}

const domain = (words, domainValue) => ({
  evidenceState: 'made-up',
  example: madeUpProse(words),
  ...(domainValue && { domainValue })
})

function original(id, data = {}) {
  return madeUpItem(
    'originalExperiment',
    `0${id}-made-up-original`,
    { id, example: madeUpProse(`Original ${id}.`), ...data },
    { 'media/assets/original.mp4': `/media/original-${id}.mp4` }
  )
}

function exampleFor(page, { originals = [], experiments = [page] } = {}) {
  const content = madeUpExperimentView(page, {
    experiments,
    kinds: { originalExperiment: originals }
  })
  return exampleOf(content.page, content, text)
}

const withExample = (style, example, data = {}) =>
  experiment(4, 'made-up-sequence', {
    exampleStyle: style,
    example: { illustration: 'media/illustrations/made-up-4.svg', ...example },
    ...data
  })

describe('#exampleOf', () => {
  test('shows a scene as a narrative, with its video last', () => {
    const page = withExample('scene', {
      scene: madeUpProse('A scene.'),
      video: { media: 'media/assets/made-up.mp4' }
    })
    page.media['media/assets/made-up.mp4'] = '/media/made-up.mp4'

    expect(exampleFor(page)).toEqual({
      style: 'scene',
      frame: { above: undefined, below: undefined, unframed: false },
      narrative: { blocks: madeUpProse('A scene.'), media: page.media },
      video: {
        src: '/media/made-up.mp4',
        poster: undefined,
        captions: undefined,
        narration: undefined,
        placement: undefined
      }
    })
  })

  test('shows the original experiment’s example, with its media, and the diagrams named around it', () => {
    const page = withExample('original', {
      diagramAbove: 'made-up-above',
      diagramBelow: 'made-up-below',
      unframed: true
    })

    expect(exampleFor(page, { originals: [original(3), original(4)] })).toEqual(
      {
        style: 'original',
        frame: {
          above: 'made-up-above',
          below: 'made-up-below',
          unframed: true
        },
        narrative: {
          blocks: madeUpProse('Original 4.'),
          media: { 'media/assets/original.mp4': '/media/original-4.mp4' }
        }
      }
    )
  })

  test('fails, naming the number, when no original experiment has it', () => {
    expect(() => exampleFor(withExample('original', {}))).toThrow(
      'No original experiment has the number 4'
    )
  })

  test('gives a tab for each domain with an example, in order, the default selected', () => {
    const page = withExample('domains', {})
    const { domains } = exampleFor(page, {
      originals: [
        original(4, {
          domainExpressions: {
            defaultDomain: 'wce',
            expressions: {
              trade: domain('Made-up trade.'),
              wce: domain('Made-up waste.', 'Less made-up waste.'),
              farming: domain('Made-up farming.')
            }
          }
        })
      ]
    })

    expect(
      domains.map(({ key, label, tabId, panelId, selected, value }) => [
        key,
        label,
        tabId,
        panelId,
        selected,
        value
      ])
    ).toEqual([
      [
        'farming',
        'Made-up farming',
        'domain-4-farming',
        'domain-4-panel-farming',
        false,
        undefined
      ],
      [
        'wce',
        'Made-up waste',
        'domain-4-wce',
        'domain-4-panel-wce',
        true,
        'Less made-up waste.'
      ],
      [
        'trade',
        'Made-up trade',
        'domain-4-trade',
        'domain-4-panel-trade',
        false,
        undefined
      ]
    ])
    expect(domains[1].blocks).toEqual(madeUpProse('Made-up waste.'))
  })

  test('selects the first domain when the default has no example', () => {
    const { domains } = exampleFor(withExample('domains', {}), {
      originals: [
        original(4, {
          domainExpressions: {
            defaultDomain: 'wce',
            expressions: { trade: domain('Made-up trade.') }
          }
        })
      ]
    })

    expect(domains.map(({ key, selected }) => [key, selected])).toEqual([
      ['trade', true]
    ])
  })

  describe('a canvas', () => {
    test('with no perspectives, has one scene and its flow, with the example’s drawing', () => {
      const { canvas } = exampleFor(
        withExample('canvas', { scene: madeUpProse('A scene.'), diagram: flow })
      )

      expect(canvas.tabs).toBeUndefined()
      expect(canvas.flows).toEqual([
        {
          caption: 'A made-up flow',
          description: 'Made-up steps',
          steps: [
            { number: '01', text: 'First', detail: 'One.', result: false },
            { number: '02', text: 'Then', detail: 'Two.', result: false },
            { number: '03', text: 'Result', detail: 'Three.', result: true }
          ],
          illustration: {
            src: '/media/drawing-4.svg',
            alt: 'A made-up drawing of Made-up experiment 4'
          },
          panelId: 'variant-panel-4',
          selected: true
        }
      ])
      expect(canvas.scenes).toEqual([
        {
          blocks: madeUpProse('A scene.'),
          media: expect.any(Object),
          panelId: 'variant-panel-4',
          tabId: undefined,
          label: undefined,
          selected: true,
          link: undefined
        }
      ])
    })

    test('with perspectives, has a tab, a flow and a scene for each, and links where a perspective says', () => {
      const linked = experiment(7, 'made-up-themes')
      const page = withExample('canvas', {
        diagram: flow,
        variants: [
          {
            id: 5,
            label: 'One view',
            scene: madeUpProse('Scene 5.'),
            illustration: 'media/illustrations/made-up-4.svg'
          },
          {
            id: 6,
            label: 'Another view',
            scene: madeUpProse('Scene 6.'),
            illustration: 'media/illustrations/made-up-4.svg',
            linksTo: 7,
            diagram: { ...flow, caption: 'Its own flow' }
          }
        ]
      })
      const { canvas } = exampleFor(page, { experiments: [page, linked] })

      expect(
        canvas.tabs.map(({ label, tabId, panelId, selected }) => [
          label,
          tabId,
          panelId,
          selected
        ])
      ).toEqual([
        ['One view', 'variant-4-5', 'variant-4-panel-5', true],
        ['Another view', 'variant-4-6', 'variant-4-panel-6', false]
      ])
      expect(
        canvas.flows.map(({ caption, panelId, selected }) => [
          caption,
          panelId,
          selected
        ])
      ).toEqual([
        ['A made-up flow', 'variant-4-panel-5', true],
        ['Its own flow', 'variant-4-panel-6', false]
      ])
      expect(
        canvas.scenes.map(({ blocks, tabId, label, link }) => [
          blocks,
          tabId,
          label,
          link
        ])
      ).toEqual([
        [madeUpProse('Scene 5.'), 'variant-4-5', 'One view', undefined],
        [
          madeUpProse('Scene 6.'),
          'variant-4-6',
          'Another view',
          { href: '/experiment/made-up-experiment-7', text: 'Open made-up 07' }
        ]
      ])
    })

    test('draws no flow when it names a drawing', () => {
      const { canvas } = exampleFor(
        withExample('canvas', {
          diagram: flow,
          drawing: 'made-up-drawing',
          tabsAfterDrawing: true
        })
      )

      expect(canvas.flows).toEqual([])
      expect(canvas.drawing).toBe('made-up-drawing')
      expect(canvas.tabsAfterDrawing).toBe(true)
    })

    test('with farming perspectives, shows each one’s farming example from its original', () => {
      const farming = (id) =>
        original(id, {
          domainExpressions: {
            defaultDomain: 'farming',
            expressions: { farming: domain(`Farming ${id}.`, `Value ${id}.`) }
          }
        })
      const page = withExample('canvas-farming', {
        variants: [5, 6].map((id) => ({
          id,
          label: `View ${id}`,
          scene: madeUpProse('Not shown.'),
          illustration: 'media/illustrations/made-up-4.svg'
        }))
      })

      const { canvas } = exampleFor(page, {
        originals: [farming(5), farming(6)]
      })

      expect(
        canvas.scenes.map(({ blocks, value, media }) => [blocks, value, media])
      ).toEqual([
        [
          madeUpProse('Farming 5.'),
          'Value 5.',
          { 'media/assets/original.mp4': '/media/original-5.mp4' }
        ],
        [
          madeUpProse('Farming 6.'),
          'Value 6.',
          { 'media/assets/original.mp4': '/media/original-6.mp4' }
        ]
      ])
    })

    test('fails, naming it, for a perspective that links to a missing experiment', () => {
      const page = withExample('canvas', {
        variants: [
          {
            id: 5,
            label: 'One view',
            scene: madeUpProse('Scene.'),
            illustration: 'media/illustrations/made-up-4.svg',
            linksTo: 9
          }
        ]
      })

      expect(() => exampleFor(page)).toThrow(
        "Experiment 4's example links to a missing one: 9"
      )
    })
  })
})
