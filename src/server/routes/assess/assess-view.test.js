import { assessView } from './assess-view.js'
import {
  madeUpAssessment,
  madeUpAssessView
} from '#/test-helpers/content-view.js'

const text = {
  methodNumbers: ['01'],
  methodTitles: ['Worth'],
  methodQuestions: ['Is it?'],
  methodDetails: ['Made up'],
  contextCallLabels: ['Made-up do'],
  contextCallHeadings: ['Do it'],
  contextCallDetails: ['Made up'],
  boardViewLinkTexts: ['A', 'B', 'C', 'D'],
  gateNames: ['Stop'],
  gateMeanings: ['Stop it'],
  callCopyDoFirst: 'Do it first',
  callCopyLearnFirst: 'Learn first',
  callCopyLater: 'Wait'
}

const view = (changes = {}, kinds = {}) =>
  assessView(
    madeUpAssessView(
      'assess',
      { ...text, ...changes },
      {
        portfolioCall: madeUpAssessment.calls,
        assessment: [],
        originalExperiment: [],
        ...kinds
      }
    ),
    {}
  )

describe('#assessView', () => {
  test('gives each call the copy named after its key', () => {
    expect(view().calls.map(({ key, copy }) => [key, copy])).toEqual([
      ['do-first', 'Do it first'],
      ['learn-first', 'Learn first'],
      ['later', 'Wait']
    ])
  })

  test('refuses copy without a call’s advice', () => {
    expect(() => view({ callCopyLater: undefined })).toThrow(
      'The assess page has no copy for the call later'
    )
  })

  test('refuses lists that should go together but are different lengths', () => {
    expect(() => view({ methodTitles: ['Worth', 'Known'] })).toThrow(
      "The assess page's method lists are not the same length"
    )
    expect(() => view({ boardViewLinkTexts: ['A'] })).toThrow(
      "The assess page's view link lists are not the same length"
    )
  })

  test('refuses more call labels than calls', () => {
    const four = ['A', 'B', 'C', 'D']
    expect(() =>
      view({
        contextCallLabels: four,
        contextCallHeadings: four,
        contextCallDetails: four
      })
    ).toThrow('The assess page describes more calls than there are')
  })
})
