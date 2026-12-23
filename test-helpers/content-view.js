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
        footerText: 'A made-up footer',
        backLinkText: '← Made-up back',
        notFoundTitle: 'Made-up not found / Made-up hub',
        notFoundHeading: 'Made-up page not found',
        notFoundTyped: 'Made-up: check the address you typed.',
        notFoundPasted: 'Made-up: check the address you pasted.',
        notFoundHomeLinkText: 'Made-up home link'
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
    },
    merged: [
      {
        idea: 11,
        title: 'A made-up merged idea',
        into: 1,
        why: 'It was made up twice.'
      }
    ]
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

const experimentPageText = {
  metaTitle: '{{experimentTitle}} / Made-up hub',
  backLinkText: '← Made-up back',
  eyebrow: 'Made-up experiment {{experimentNumber}}',
  wildCardStamp: 'Made-up inspiration only',
  heroIllustrationTitle: 'A drawing of {{experimentTitle}}',
  problemHeading: 'The made-up problem',
  evidenceHeading: 'What made-up people told us',
  evidenceSummary: 'Made-up evidence',
  quotesHeading: 'What made-up people said',
  evidenceGapLabel: 'Not yet made up',
  ideaHeading: 'The made-up idea',
  ideaNoteLabel: 'Made-up note',
  figureOpensInNewTab: '(opens the made-up image in a new tab)',
  passportCountLine:
    '{{topicCount}} made-up topics · {{questionCount}} questions',
  passportGroupCountOne: '{{questionCount}} made-up question',
  passportGroupCountMany: '{{questionCount}} made-up questions',
  benefitsHeading: 'Made-up benefits',
  whereLabel: 'Made-up where',
  whereTagFarming: 'Made-up farming',
  whereTagWaste: 'Made-up waste',
  whereTagTrade: 'Made-up trade',
  whoLabel: 'Made-up who',
  whatLabel: 'Made-up what',
  whyLabel: 'Why it matters, made up',
  statsContextNote: 'Made-up context.',
  pointsHeading: 'At a made-up glance',
  exampleHeading: 'A made-up example',
  exampleSceneLabel: 'What this could look like, made up',
  perspectiveTabsLabel: 'Made-up perspectives',
  domainTabsLabel: 'Made-up domains',
  domainTabFarming: 'Made-up farming',
  domainTabWaste: 'Made-up waste',
  domainTabTrade: 'Made-up trade',
  domainOutcomeLabel: 'Made-up outcome',
  openLinkedExperiment: 'Open made-up experiment {{experimentNumber}} →',
  exampleIllustrationTitle: 'A made-up drawing of {{experimentTitle}}',
  silentVideoLabel: 'A silent made-up animation of {{experimentTitle}}',
  videoPlayText: 'Play',
  videoPauseText: 'Pause',
  videoPlayLabel: 'Play the made-up animation',
  videoPauseLabel: 'Pause the made-up animation',
  videoCaptionsTrackLabel: 'Made-up English',
  smallestHeading: 'The smallest made-up experiment',
  flipFrontLabel: 'The made-up experiment',
  flipBackLabel: 'The made-up question',
  flipHint: 'Why this made-up test first',
  flipTurnOverText: 'Turn over',
  flipTurnOverLabel: 'Turn over: show the made-up question',
  flipTurnBackText: 'Turn back',
  flipTurnBackLabel: 'Turn back: show the made-up experiment',
  makeOrBreakLabel: 'Made-up make-or-break question',
  whyFirstLabel: 'Why it comes first, made up',
  stopIfLabel: 'Stop if, made up',
  connectionsHeading: 'Made-up connections',
  inPackHeading: 'Elsewhere in the made-up pack',
  defraWorkHeading: 'Made-up work this touches',
  newIdeaLabel: 'NEW',
  comingSoonText: 'Coming made-up soon',
  metadataLabel: 'Made-up details',
  runAloneLabel: 'Run alone, made up?',
  standaloneText: 'Made-up standalone',
  notStandaloneText: 'Not made-up standalone',
  priorityOutcomesLabel: 'Made-up priority outcomes',
  exploreSummary: 'How to test the made-up idea',
  hypothesisHeading: 'Made-up hypothesis',
  howItCouldWorkHeading: 'How it could work, made up',
  aiOpportunityHeading: 'Made-up AI opportunity',
  stillToLearnHeading: 'Still to make up',
  cautionHeading: 'Handle the made-up with care',
  pagerPreviousLabel: 'Previous made-up experiment',
  pagerPreviousLink: '← {{previousTitle}}',
  pagerNextLabel: 'Next made-up experiment',
  pagerNextLink: '{{nextTitle}} →',
  pagerReturnLabel: 'Back to the made-up area',
  pagerReturnFirstLink: '← {{areaName}}',
  pagerReturnLastLink: '{{areaName}} ↗'
}

/**
 * A made-up experiment with everything its page shows, in an area. Its fields can be changed
 * with `data`.
 */
export function madeUpFullExperiment(id, area, data = {}) {
  const drawing = `media/illustrations/made-up-${id}.svg`
  return madeUpItem(
    'experiment',
    `made-up-experiment-${id}`,
    {
      id,
      area,
      order: id,
      title: `Made-up experiment ${id}`,
      role: 'core',
      roleNote: `Made-up note ${id}.`,
      problem: madeUpProse('A made-up problem.', 'More of it.'),
      theIdea: madeUpProse('A made-up idea.'),
      exampleStyle: 'scene',
      example: { illustration: drawing, scene: madeUpProse('A scene.') },
      smallestExperiment: { first: 'Try something made up.' },
      value: {
        where: 'Made-up places',
        whereNote: 'Anywhere made up.',
        who: 'Made-up people.',
        what: 'Made-up things.',
        howMuch: 'A made-up amount.',
        stats: []
      },
      connectedIdeas: { inPack: [], defraWork: [] },
      meta: { standalone: true, standaloneNote: 'It can run on its own.' },
      explore: {},
      evidence: { who: 'Made-up people we did not speak to.', quotes: [] },
      ...data
    },
    { [drawing]: `/media/drawing-${id}.svg` }
  )
}

// Made-up entries for a diagram's list: as many as the diagram has places for
const madeUpList = (name, count) =>
  Array.from({ length: count }, (_, index) => `Made-up ${name} ${index + 1}`)

/** The diagram page items' made-up data, by key, each list as long as its diagram draws. */
export const madeUpDiagramPages = {
  'diagram-evidence-stack': {
    text: {
      eyebrow: 'From made-up foundation to answers',
      foundationAriaLabel: 'Made-up foundation',
      foundationTitle: 'The made-up foundation',
      foundationSources: madeUpList('source', 4),
      graphAriaLabel: 'Made-up graph',
      graphTitle: 'The made-up graph',
      graphSubtitle: 'connects made-up things',
      graphImageTitle: 'Made-up entities, connected',
      graphEntityLabels: madeUpList('entity', 7),
      graphMeta: madeUpList('meta', 4),
      capabilityAriaLabel: 'Made-up capability',
      capabilityKicker: 'A made-up capability',
      capabilityTitle: 'The made-up engine',
      capabilityPrompt: 'What is made up?',
      branchesAriaLabel: 'Made-up questions and answers',
      branchQuestions: madeUpList('question', 3),
      branchAnswers: madeUpList('answer', 3)
    }
  },
  'diagram-inquiry-stack': {
    text: {
      eyebrow: 'From made-up information to an answer',
      foundationAriaLabel: 'Made-up information',
      foundationTitle: 'The made-up information',
      foundationSources: madeUpList('source', 5),
      engineAriaLabel: 'Made-up engine',
      engineTitle: 'The made-up engine',
      engineDimensions: madeUpList('dimension', 6),
      branchesAriaLabel: 'Made-up questions and answers',
      branchQuestions: madeUpList('question', 4),
      branchHorizons: madeUpList('horizon', 4),
      branchAnswers: madeUpList('answer', 4)
    }
  },
  'diagram-assembly-line': {
    text: {
      stepKickers: madeUpList('step', 4),
      stepTitles: madeUpList('title', 4),
      passportSources: madeUpList('source', 4),
      contextFileDetail: 'One made-up file.',
      decideKicker: 'Made-up step 5',
      branchQuestions: madeUpList('question', 3),
      apiEyebrow: 'A made-up API line',
      apiStepAriaLabels: madeUpList('API step', 5),
      apiChecks: madeUpList('API check', 2),
      apiOutputs: madeUpList('API output', 2),
      apiBranchAnswers: madeUpList('API answer', 3),
      uiEyebrow: 'A made-up UI line',
      uiStepAriaLabels: madeUpList('UI step', 5),
      uiChecks: madeUpList('UI check', 1),
      uiOutputs: madeUpList('UI output', 1),
      uiBranchAnswers: madeUpList('UI answer', 3)
    }
  },
  'diagram-know-before-you-build': {
    text: {
      eyebrow: 'The made-up picture',
      imageTitle: 'A made-up guide',
      imageDescription: 'Made-up sources feed made-up guides.',
      sourceLabels: madeUpList('source', 2),
      guideLabels: madeUpList('guide', 4),
      guideNotes: madeUpList('note', 4),
      reachLabel: 'Where made-up teams reach it',
      reachNote: 'Made-up places',
      audienceLabel: 'Made-up teams',
      caption: 'A made-up caption.'
    }
  },
  'diagram-prevent-reconcile': {
    text: {
      caption: 'Made-up today versus tomorrow',
      todayTitle: 'Made-up today',
      todaySteps: madeUpList('step', 9),
      tomorrowTitle: 'Made-up tomorrow',
      tomorrowSteps: madeUpList('tomorrow', 2),
      tomorrowQuote: 'Something made up may be wrong.',
      checkInformation: 'Check the made-up information'
    },
    prose: {
      inconsistencyPanel: [
        ...madeUpProse('A made-up panel.'),
        {
          type: 'list',
          ordered: false,
          items: [
            madeUpProse('A made-up signal'),
            [
              {
                type: 'paragraph',
                content: [{ text: 'A strong made-up signal', strong: true }]
              }
            ]
          ]
        }
      ]
    }
  },
  'diagram-prevent-reconcile-shift': {
    text: {
      intro: 'This shifts made-up effort:',
      join: 'and:',
      shiftFrom: madeUpList('from', 2),
      shiftTo: madeUpList('to', 2)
    }
  },
  'diagram-delivery-passport': {
    text: {
      carouselAriaLabel: 'Made-up carouselAriaLabel',
      carouselRoleDescription: 'made-up carousel',
      eyebrow: 'Made-up eyebrow',
      disclaimer: 'Made-up disclaimer',
      slideRoleDescription: 'made-up slide',
      slideAriaLabel:
        'Made-up {{slideNumber}} of {{slideCount}}: {{slideTitle}}',
      slideTitles: madeUpList('slideTitles', 7),
      slideLeads: madeUpList('slideLeads', 7),
      slideNotes: madeUpList('slideNotes', 7),
      previousLabel: 'Made-up previousLabel',
      nextLabel: 'Made-up nextLabel',
      dotLabel: 'Made-up screen {{slideNumber}}: {{slideTitle}}',
      status: 'Made-up screen {{slideNumber}} of {{slideCount}}',
      screenLogotypeLines: madeUpList('screenLogotypeLines', 3),
      screenServiceName: 'Made-up screenServiceName',
      screenNavItems: madeUpList('screenNavItems', 3),
      routeStageNames: madeUpList('routeStageNames', 8),
      routeStageStatuses: madeUpList('routeStageStatuses', 8),
      serviceCaption: 'Made-up serviceCaption',
      backToPassportLink: 'Made-up backToPassportLink',
      describeCaption: 'Made-up describeCaption',
      describeHeading: 'Made-up describeHeading',
      describeLabels: madeUpList('describeLabels', 3),
      describeValues: madeUpList('describeValues', 3),
      describeButton: 'Made-up describeButton',
      checkBackLink: 'Made-up checkBackLink',
      checkHeading: 'Made-up checkHeading',
      checkKeys: madeUpList('checkKeys', 5),
      checkValues: madeUpList('checkValues', 5),
      checkSuggestedNote: 'Made-up checkSuggestedNote',
      checkChangeLink: 'Made-up checkChangeLink',
      checkButton: 'Made-up checkButton',
      routeHeading: 'Made-up routeHeading',
      routeHint: 'Made-up routeHint',
      routeWarning: 'Made-up routeWarning',
      routeDoneTag: 'Made-up routeDoneTag',
      routeButton: 'Made-up routeButton',
      passportHeading: 'Made-up passportHeading',
      passportInset: 'Made-up passportInset',
      passportPlatformNote: 'Made-up passportPlatformNote',
      askCaption: 'Made-up askCaption',
      askHeading: 'Made-up askHeading',
      askSubheading: 'Made-up askSubheading',
      askQuestion: 'Made-up askQuestion',
      askAnswerIntro: 'Made-up askAnswerIntro',
      askAnswerItems: madeUpList('askAnswerItems', 3),
      askAnswerSource: 'Made-up askAnswerSource',
      askInputPlaceholder: 'Made-up askInputPlaceholder',
      askButton: 'Made-up askButton',
      bookCaption: 'Made-up bookCaption',
      bookHeading: 'Made-up bookHeading',
      bookSummaryKeys: madeUpList('bookSummaryKeys', 2),
      bookStatus: 'Made-up bookStatus',
      bookOwner: 'Made-up bookOwner',
      bookSubheading: 'Made-up bookSubheading',
      bookChecks: madeUpList('bookChecks', 5),
      bookCheckResults: madeUpList('bookCheckResults', 5),
      bookButton: 'Made-up bookButton',
      readyPanelTitle: 'Made-up readyPanelTitle',
      readyPanelDetail: 'Made-up readyPanelDetail',
      readyStatusTag: 'Made-up readyStatusTag',
      readyButton: 'Made-up readyButton'
    }
  },
  'diagram-proactive-funding': {
    text: {
      ariaLabel: 'Made-up today versus made-up tomorrow',
      columnLabels: ['Made-up today', 'Made-up towards'],
      columnTitles: ['The made-up model', 'The proactive made-up model'],
      currentSteps: madeUpList('current step', 8),
      proactiveSteps: madeUpList('proactive step', 5),
      noteLead: 'A made-up lead.',
      noteBody: 'A made-up body.'
    }
  },
  'diagram-living-land-shift': {
    text: {
      ariaLabel: 'Made-up reactive versus made-up living',
      columnLabels: ['Made-up today', 'The made-up future'],
      columnTitles: ['Made-up reactive', 'Made-up living'],
      reactiveSteps: madeUpList('reactive step', 6),
      livingRecordSteps: madeUpList('living step', 6)
    }
  },
  'diagram-know-before-team': {
    text: {
      ariaLabel: 'Made-up late versus made-up early',
      columnLabels: ['Made-up today', 'With a made-up guide'],
      columnTitles: ['Made-up late', 'Made-up early'],
      todaySteps: madeUpList('late step', 6),
      withGuideSteps: madeUpList('early step', 4)
    }
  }
}

const diagramItems = Object.fromEntries(
  Object.entries(madeUpDiagramPages).map(([key, data]) => [
    `page/${key}`,
    madeUpItem('page', key, data)
  ])
)

/**
 * An experiment page's content, with the shared parts: the experiment as the page, the other
 * experiments, and the make-or-break questions and priority outcomes.
 */
export function madeUpExperimentView(
  experiment,
  { experiments = [experiment], text = {}, kinds = {} } = {}
) {
  return madeUpView({
    page: experiment,
    items: {
      'page/experiment-page': madeUpItem('page', 'experiment-page', {
        text: { ...experimentPageText, ...text }
      }),
      ...diagramItems
    },
    kinds: {
      experiment: experiments,
      makeOrBreak: [],
      priorityOutcomeMap: [],
      priorityOutcome: [],
      originalExperiment: [],
      ...kinds
    }
  })
}

const publicationText = {
  metaTitle: 'Made-up publication',
  metaDescription: 'Made-up metaDescription',
  toolbarLabel: 'Made-up toolbarLabel',
  backToPackLink: 'Made-up backToPackLink',
  scopeLabel: 'Made-up scopeLabel',
  scopeHeading: 'Made-up scopeHeading',
  scopeWholePack: 'Made-up scopeWholePack',
  scopeAreaButton: '{{areaNumber}} {{areaName}}',
  pageCount: '{{experimentCount}} made-up pages',
  printButton: 'Made-up printButton',
  monthNames: [
    'Made-up January',
    'Made-up February',
    'Made-up March',
    'Made-up April',
    'Made-up May',
    'Made-up June',
    'Made-up July',
    'Made-up August',
    'Made-up September',
    'Made-up October',
    'Made-up November',
    'Made-up December'
  ],
  coverEyebrow: 'Made-up pack / {{monthName}} {{year}}',
  coverNote:
    '{{areaCount}} made-up areas and {{experimentCount}} made-up experiments.',
  introEyebrow: 'Made-up introEyebrow',
  introHeading: 'Made-up introHeading',
  areaContinuedEyebrow: '{{areaName}} / made-up continued',
  newIdeaNumber: 'Made-up new',
  comingSoonText: 'Made-up comingSoonText',
  experimentEyebrow: 'Made-up experiment {{experimentNumber}}',
  experimentContinuedEyebrow:
    'Made-up experiment {{experimentNumber}} / continued',
  wildCardStamp: 'Made-up wildCardStamp',
  illustrationTitle: 'A made-up drawing of {{experimentTitle}}',
  runAloneLabel: 'Made-up runAloneLabel',
  standaloneText: 'Made-up standaloneText',
  notStandaloneText: 'Made-up notStandaloneText',
  priorityOutcomesLabel: 'Made-up priorityOutcomesLabel',
  ideaHeading: 'Made-up ideaHeading',
  hypothesisHeading: 'Made-up hypothesisHeading',
  problemHeading: 'Made-up problemHeading',
  evidenceHeading: 'Made-up evidenceHeading',
  evidenceGapLabel: 'Made-up evidenceGapLabel',
  benefitsHeading: 'Made-up benefitsHeading',
  whereLabel: 'Made-up whereLabel',
  whoLabel: 'Made-up whoLabel',
  whatLabel: 'Made-up whatLabel',
  whyLabel: 'Made-up whyLabel',
  statsContextNote: 'Made-up statsContextNote',
  howItCouldWorkHeading: 'Made-up howItCouldWorkHeading',
  aiOpportunityHeading: 'Made-up aiOpportunityHeading',
  exampleHeading: 'Made-up exampleHeading',
  exampleDomainFarming: 'Made-up exampleDomainFarming',
  exampleDomainWaste: 'Made-up exampleDomainWaste',
  exampleDomainTrade: 'Made-up exampleDomainTrade',
  exampleOutcomeLabel: 'Made-up exampleOutcomeLabel',
  smallestHeading: 'Made-up smallestHeading',
  makeOrBreakHeading: 'Made-up makeOrBreakHeading',
  whyFirstLabel: 'Made-up whyFirstLabel',
  stopIfLabel: 'Made-up stopIfLabel',
  ordinalWords: ['one', 'two', 'three'],
  phaseLine: 'Made-up phase {{ordinal}}: {{heading}}. {{body}}',
  missionLine: 'Made-up mission {{ordinal}}: {{heading}}. {{body}}',
  partLine: '{{heading}}, made up. {{body}}',
  stillToLearnHeading: 'Made-up stillToLearnHeading',
  cautionHeading: 'Made-up cautionHeading',
  connectionsHeading: 'Made-up connectionsHeading',
  connectionNewLabel: 'MADE-UP NEW',
  whereItFitsHeading: 'Made-up whereItFitsHeading',
  whereItFitsStandalone: 'Made-up whereItFitsStandalone',
  whereItFitsNotStandalone: 'Made-up whereItFitsNotStandalone',
  backCoverEyebrow: 'Made-up backCoverEyebrow',
  backCoverHeading: 'Made-up backCoverHeading',
  backCoverBody: 'Made-up backCoverBody'
}

/**
 * The publication's content, with the shared parts: the experiments it prints and what their
 * sheets read.
 */
export function madeUpPublicationView({
  experiments = [],
  text = {},
  kinds = {}
} = {}) {
  return madeUpView({
    items: {
      'page/publication': madeUpItem('page', 'publication', {
        text: { ...publicationText, ...text }
      }),
      ...diagramItems
    },
    kinds: {
      experiment: experiments,
      originalExperiment: [],
      makeOrBreak: [],
      priorityOutcomeMap: [],
      priorityOutcome: [],
      ...kinds
    }
  })
}

/** A made-up original idea, as the assessment pages list it, with its illustration's address. */
export const madeUpOriginal = (id, data = {}) =>
  madeUpItem(
    'originalExperiment',
    `${String(id).padStart(2, '0')}-made-up-idea`,
    {
      id,
      title: `Made-up idea ${id}`,
      proposition: `A made-up proposition for idea ${id}.`,
      horizon: 'Now',
      illustration: 'media/illustrations/made-up.svg',
      cardColour: 'yellow',
      strategy: {
        primaryMission: 'M1',
        rationale: `A made-up reason for idea ${id}.`
      },
      value: {
        lenses: ['A made-up lens'],
        valueChain: ['A made-up step', 'A made-up result']
      },
      ...data
    },
    { 'media/illustrations/made-up.svg': `/media/drawing-original-${id}.svg` }
  )

/** What the assessment pages share: their header, the calls, missions, teams and horizons. */
export const madeUpAssessment = {
  navigation: madeUpItem('page', 'assess-navigation', {
    text: {
      wordmarkText: 'Made-up pack',
      wordmarkAriaLabel: 'Made-up pack home',
      navAriaLabel: 'Made-up navigation',
      navLinkTexts: [
        'Ideas',
        'Teams',
        'Missions',
        'Themes',
        'People',
        'Challenges',
        'Export'
      ]
    }
  }),
  calls: ['do-first', 'learn-first', 'later'].map((key) =>
    madeUpItem(
      'portfolioCall',
      key,
      { name: `MADE-UP ${key.toUpperCase()}` },
      {}
    )
  ),
  missions: [1, 2, 3].map((n) =>
    madeUpItem('transformationMission', `m${n}`, {
      code: `M${n}`,
      name: `Made-up mission ${n}`,
      prompt: `What would made-up mission ${n} ask?`
    })
  ),
  teams: ['wayfinders', 'delivery-team', 'radical-team'].map((key) =>
    madeUpItem('deliveryTeam', key, {
      name: key.toUpperCase(),
      shortName: `Made-up ${key}`,
      title: `A made-up ${key}`,
      composition: 'Made-up people',
      mission: 'To try made-up ideas.',
      bestWhen: 'The idea is made up.',
      boundary: 'Anything real.'
    })
  ),
  horizons: ['Now', 'Next', 'Later'].map((name) =>
    madeUpItem('horizon', name.toLowerCase(), { name })
  )
}

/** An assessment page's content: its page item, the shared header, and the kinds it lists. */
export function madeUpAssessView(key, text, kinds = {}) {
  return madeUpView({
    page: madeUpItem('page', key, { text }),
    items: { 'page/assess-navigation': madeUpAssessment.navigation },
    kinds
  })
}
