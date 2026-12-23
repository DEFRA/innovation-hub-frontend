/**
 * Made-up content, as the backend's content view gives it, for page tests. Nothing here is real.
 * Each page test adds its own page, items and kinds to the shared parts every page reads.
 */

const paragraph = (text) => ({ type: 'paragraph', content: [{ text }] })

/** Made-up prose: one paragraph for each text. */
export const madeUpProse = (...texts) => texts.map(paragraph)

/** A made-up item, with media addresses for the paths it names. */
export function madeUpItem(kind, key, data, media = {}) {
  return { kind, key, data, media }
}

export const madeUpAreas = [
  madeUpItem('area', 'made-up-sequence', {
    number: '01',
    name: 'Made-up sequence',
    template: 'sequencing',
    colour: 'coral',
    eyebrow: 'A made-up eyebrow',
    standfirst: madeUpProse('A made-up standfirst.', 'And a second paragraph.')
  }),
  madeUpItem('area', 'made-up-themes', {
    number: '02',
    name: 'Made-up themes',
    template: 'themes',
    colour: 'yellow',
    eyebrow: 'Another made-up eyebrow',
    standfirst: madeUpProse('Made-up themes.'),
    groups: [
      {
        name: 'A made-up group',
        note: 'Made up.',
        entries: [
          { idea: 3, title: 'A made-up entry', line: 'Made up.' },
          { title: 'No page yet', line: 'Made up.' }
        ]
      }
    ]
  })
]

const siteItems = {
  'page/layout': madeUpItem(
    'page',
    'layout',
    {
      text: {
        metaTitle: 'Made-up hub',
        metaDescription: 'A made-up description',
        skipLinkText: 'Skip to the made-up content',
        headerWordmark: 'Made-up hub',
        headerHomeLabel: 'Made-up hub home',
        menuButtonText: 'Made-up menu',
        menuButtonCloseText: 'Made-up close',
        navLabel: 'Made-up areas',
        navStoriesLinkText: 'Made-up stories',
        navInvestmentLinkText: 'How it was made up',
        footerText: 'A made-up footer'
      },
      media: { favicon: 'media/images/icon.svg' }
    },
    { 'media/images/icon.svg': '/media/icon-key.svg' }
  ),
  'pack/pack': madeUpItem('pack', 'pack', {
    navigation: madeUpAreas.map(({ key, data }) => ({
      area: key,
      label: data.name
    })),
    landing: {
      title: 'A made-up pack',
      standfirst: 'A made-up standfirst for the pack.',
      sections: [
        { heading: 'A made-up section', body: madeUpProse('Made-up body.') },
        {
          heading: 'Where to start',
          body: madeUpProse('Start somewhere made up.'),
          starts: [
            {
              slug: 'a-made-up-experiment',
              title: 'A made-up experiment',
              reason: 'It is made up.'
            },
            { title: 'No page yet', reason: 'Also made up.' }
          ],
          closing: 'Then stop.'
        }
      ],
      note: 'A made-up note.',
      voices: ['made-up-voice']
    }
  })
}

/** A content view with the shared parts, and the page's own. */
export function madeUpView({ page, items = {}, kinds = {} } = {}) {
  return {
    version: {
      id: 'made-up-version',
      contentDate: '2026-12-22T13:16:00.000Z'
    },
    ...(page && { page }),
    items: { ...siteItems, ...items },
    kinds: { area: madeUpAreas, ...kinds }
  }
}

const homeText = {
  heroUpdatedText: 'Made up on {{lastUpdatedDate}}',
  heroJumpLinkText: 'See the made-up areas',
  briefingLabel: 'Read this made-up part first',
  briefingHeading: 'How to read the made-up pack',
  storiesEyebrow: 'Where the made-up ideas came from',
  storiesHeadingStart: 'The made-up ideas started with',
  storiesHeadingMark: 'a made-up conversation',
  storiesHeadingEnd: '.',
  storiesText: 'Made-up people asked made-up questions.',
  storiesActionText: 'Meet the made-up people',
  storiesVoiceQuote: '“{{question}}”',
  storiesMoreText: 'And more made-up people',
  investmentEyebrow: 'How it was made up',
  investmentHeadingStart: 'From {{ideaCount}} made-up ideas to',
  investmentHeadingMark: 'a first made-up few',
  investmentHeadingEnd: '.',
  investmentText: 'How the made-up ideas were scored.',
  investmentActionText: 'See how it was made up',
  areaIndexEyebrow: 'Pick a made-up area',
  areaIndexHeading: 'Two made-up areas.',
  areaIndexIntro: 'Each one is laid out a different way.',
  areaCardCountCard: '{{itemCount}} made-up card',
  areaCardCountCards: '{{itemCount}} made-up cards',
  areaCardCountEntry: '{{itemCount}} made-up entry',
  areaCardCountEntries: '{{itemCount}} made-up entries'
}

const madeUpPerson = (key, data) =>
  madeUpItem(
    'inspirationPerson',
    key,
    { role: 'Made up', portrait: `media/${key}.png`, ...data },
    { [`media/${key}.png`]: `/media/${key}-key.png` }
  )

/** A made-up experiment of an area, with only its number. */
export const madeUpExperiment = (id, area) =>
  madeUpItem('experiment', `made-up-${id}`, { id, area })

/** The home page's content, with the shared parts. */
export function madeUpHomeView(changes = {}) {
  return madeUpView({
    page: madeUpItem('page', 'home', { text: homeText }),
    items: {
      'investment/investment': madeUpItem('investment', 'investment', {
        recommendations: [
          {
            key: 'start',
            items: [{ scored: 'second-scored' }, { scored: 'first-scored' }]
          },
          { key: 'later', items: [{ scored: 'first-scored' }] }
        ]
      })
    },
    kinds: {
      experiment: [
        madeUpExperiment(1, 'made-up-sequence'),
        madeUpExperiment(2, 'made-up-sequence'),
        // Also an entry of the themes area's group, so counted once
        madeUpExperiment(3, 'made-up-themes')
      ],
      inspirationPerson: [
        madeUpPerson('made-up-face', { name: 'A face' }),
        madeUpPerson('made-up-voice', {
          name: 'A voice',
          question: 'Is it real?'
        })
      ],
      scoredItem: [
        madeUpItem('scoredItem', 'first-scored', {
          canvas: 'made-up-canvas',
          label: 'The first made-up canvas'
        }),
        madeUpItem('scoredItem', 'second-scored', {
          canvas: 'another-canvas',
          label: 'The second made-up canvas'
        })
      ],
      canvas: [
        madeUpItem('canvas', 'made-up-canvas', { colour: 'green' }),
        madeUpItem('canvas', 'another-canvas', { colour: 'blue' })
      ]
    },
    ...changes
  })
}

const areaPageText = {
  metaTitle: '{{areaName}} / Made-up hub',
  backLinkText: '← Made-up back',
  exportLinkText: 'Export this made-up area',
  contentsLabel: '{{areaName}} contents',
  footerPreviousLabel: 'Previous made-up area',
  footerPreviousLink: '← {{areaName}}',
  footerAllAreasLabel: 'All made-up areas',
  footerAllAreasLink: '← The made-up areas',
  footerNextLabel: 'Next made-up area',
  footerNextLink: '{{areaName}} →',
  footerStartLabel: 'Back to the made-up start',
  footerStartLink: 'The made-up areas ↗'
}

/**
 * An area page's content, with the shared parts: the area with this key as the page, the
 * area-page item's copy, with any more names a template asks for, and the experiments.
 */
export function madeUpAreaView(key, { text = {}, experiments = [] } = {}) {
  const view = madeUpView({
    items: {
      'page/area-page': madeUpItem('page', 'area-page', {
        text: { ...areaPageText, ...text }
      })
    },
    kinds: { experiment: experiments }
  })
  view.page = view.kinds.area.find((area) => area.key === key)
  return view
}

/** A made-up experiment with what its card shows, in an area, with a role. */
export function madeUpCuratedExperiment(id, area, role) {
  const drawing = `media/illustrations/made-up-${id}.svg`
  return madeUpItem(
    'experiment',
    `made-up-experiment-${id}`,
    {
      id,
      area,
      role,
      title: `Made-up experiment ${id}`,
      roleNote: `Made-up note ${id}.`,
      example: { illustration: drawing }
    },
    { [drawing]: `/media/drawing-${id}.svg` }
  )
}
