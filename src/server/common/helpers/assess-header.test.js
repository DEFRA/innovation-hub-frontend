import { assessHeader } from './assess-header.js'
import { madeUpAssessment } from '#/test-helpers/content-view.js'

describe('#assessHeader', () => {
  test('gives the wordmark, and the links in order, marking the page itself', () => {
    const header = assessHeader(madeUpAssessment.navigation, '/assess/missions')

    expect(header.text).toEqual({
      headerWordmark: 'Made-up pack',
      headerHomeLabel: 'Made-up pack home',
      navLabel: 'Made-up navigation'
    })
    expect(header.links.map(({ href }) => href)).toEqual([
      '/#experiments',
      '/assess/teams',
      '/assess/missions',
      '/assess/themes',
      '/assess/personas',
      '/challenges',
      '/publication'
    ])
    expect(header.links.filter(({ current }) => current)).toEqual([
      { href: '/assess/missions', text: 'Missions', current: true }
    ])
  })

  test('marks no link when the page is not one of them', () => {
    expect(
      assessHeader(madeUpAssessment.navigation, '/assess').links.some(
        ({ current }) => current
      )
    ).toBe(false)
  })

  test('refuses copy without a text for each link', () => {
    const navigation = {
      data: {
        text: {
          ...madeUpAssessment.navigation.data.text,
          navLinkTexts: ['One']
        }
      }
    }
    expect(() => assessHeader(navigation, '/assess')).toThrow(
      'The assess navigation needs 7 link texts, not 1'
    )
  })
})
