import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpItem,
  madeUpProse,
  madeUpView
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// Made-up copy, worded after the GOV.UK model statement
const text = {
  metaTitle: 'Accessibility statement / Made-up pack',
  metaDescription: 'Accessibility statement for the {{siteName}} website.',
  eyebrow: 'Accessibility',
  title: 'Accessibility statement for {{siteName}}',
  howAccessibleHeading: 'How accessible this website is',
  howAccessibleNoKnownIssues: 'No known made-up failures.',
  howAccessibleKnownIssues: 'Some made-up parts fail.',
  notYetTestedIntro: 'We have not yet tested:',
  feedbackHeading: 'Feedback and contact information',
  feedbackText: 'Email {{contactEmail}}. We reply in {{responseDays}} days.',
  reportingHeading: 'Reporting accessibility problems with this website',
  reportingText: 'Contact {{contactEmail}}.',
  enforcementHeading: 'Enforcement procedure',
  technicalHeading: 'Technical information about this website’s accessibility',
  technicalText: '{{organisation}} is committed to made-up access.',
  complianceHeading: 'Compliance status',
  complianceFull: 'Made-up fully compliant.',
  compliancePartial: 'Made-up partially compliant.',
  nonAccessibleHeading: 'Non-accessible content',
  nonAccessibleIntro: 'The made-up content below fails.',
  nonComplianceHeading: 'Non-compliance with the accessibility regulations',
  nonComplianceItem:
    '{{issue}} This fails criterion {{criterion}}. Fixed by {{fixBy}}.',
  improvingHeading: 'What we’re doing to improve accessibility',
  improvingText: 'Before the next review we plan to complete {{notYetTested}}.',
  notYetTestedJoin: ', and ',
  preparationHeading: 'Preparation of this accessibility statement',
  preparedText: 'Prepared on {{preparedOn}}, reviewed on {{lastReviewedOn}}.',
  testedText: 'Tested on {{lastTestedOn}} by {{testedBy}}.',
  testingMethodText: 'We tested all {{pagesTested}} pages, using {{tools}}:',
  toolsJoin: ' and '
}

const prose = {
  intro: madeUpProse('This statement applies to {{siteUrl}}.'),
  enforcement: [
    {
      type: 'paragraph',
      content: [
        { text: 'The made-up commission enforces it. Contact the ' },
        {
          link: 'https://www.equalityadvisoryservice.com/',
          content: [{ text: 'made-up advisory service' }]
        },
        { text: '.' }
      ]
    }
  ]
}

const statement = {
  siteName: 'Made-up pack',
  siteUrl: 'made-up.example',
  organisation: 'A made-up team',
  contactEmail: 'access@made-up.example',
  responseDays: '5',
  compliance: 'full',
  preparedOn: '1 December 2026',
  lastReviewedOn: '2 December 2026',
  lastTestedOn: '3 December 2026',
  testedBy: 'a made-up tester',
  testing: {
    pagesTested: 12,
    tools: ['made-up checker', 'another'],
    manualChecks: ['keyboard', 'zoom']
  },
  nonCompliances: [],
  notYetTested: ['the made-up download', 'screen readers']
}

describe('/accessibility', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  function answer(changes = {}) {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: madeUpView({
        page: madeUpItem('page', 'accessibility', { text, prose }),
        items: {
          'accessibilityStatement/accessibility-statement': madeUpItem(
            'accessibilityStatement',
            'accessibility-statement',
            { ...statement, ...changes }
          )
        }
      })
    })
  }

  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
    answer()
  })

  async function open() {
    const response = await server.inject({
      url: '/accessibility',
      auth: signedIn()
    })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  test('reads the page and the statement by their addresses', async () => {
    await open()

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/accessibility')
    expect(query.getAll('item')).toContain(
      'accessibilityStatement/accessibility-statement'
    )
  })

  test('follows the GOV.UK model statement', async () => {
    const $ = await open()

    expect($('main').attr('class')).toBe('statement')
    expect($('h1').text()).toBe('Accessibility statement for Made-up pack')
    expect($('meta[name="description"]').attr('content')).toBe(
      'Accessibility statement for the Made-up pack website.'
    )
    expect(
      $('main h2')
        .map((_i, el) => $(el).text())
        .get()
    ).toEqual([
      'How accessible this website is',
      'Feedback and contact information',
      'Reporting accessibility problems with this website',
      'Enforcement procedure',
      'Technical information about this website’s accessibility',
      'What we’re doing to improve accessibility',
      'Preparation of this accessibility statement'
    ])
    expect($('main h3').first().text()).toBe('Compliance status')
    expect(
      $('a[href="https://www.equalityadvisoryservice.com/"]')
    ).toHaveLength(1)
  })

  test('fills the wording with the statement’s facts, the contact address as a link', async () => {
    const $ = await open()

    expect($('main p').eq(1).text()).toBe(
      'This statement applies to made-up.example.'
    )
    const feedback = $('h2:contains("Feedback") + p')
    expect(feedback.text()).toBe(
      'Email access@made-up.example. We reply in 5 days.'
    )
    expect(feedback.find('a').attr('href')).toBe(
      'mailto:access@made-up.example'
    )
    expect($('h2:contains("improve") + p').text()).toBe(
      'Before the next review we plan to complete the made-up download, and screen readers.'
    )
    expect($('main p:contains("We tested all")').text()).toBe(
      'We tested all 12 pages, using made-up checker and another:'
    )
  })

  test('says a fully compliant site has no known failures, with no non-accessible content', async () => {
    const $ = await open()

    expect($('h2:contains("How accessible") + p').text()).toBe(
      'No known made-up failures.'
    )
    expect($('h3:contains("Compliance") + p').text()).toBe(
      'Made-up fully compliant.'
    )
    expect($('main h3:contains("Non-accessible")')).toHaveLength(0)
  })

  test('lists each failure of a partly compliant site', async () => {
    answer({
      compliance: 'partial',
      nonCompliances: [
        { issue: 'A made-up issue.', criterion: '1.1.1', fixBy: 'June 2027' }
      ]
    })
    const $ = await open()

    expect($('h2:contains("How accessible") + p').text()).toBe(
      'Some made-up parts fail.'
    )
    expect($('h3:contains("Compliance") + p').text()).toBe(
      'Made-up partially compliant.'
    )
    expect($('main h4').text()).toBe(
      'Non-compliance with the accessibility regulations'
    )
    expect($('h4 + ul li').text()).toBe(
      'A made-up issue. This fails criterion 1.1.1. Fixed by June 2027.'
    )
  })
})
