import { areaQuery, areaView } from './area-view.js'
import { madeUpAreaView } from '#/test-helpers/content-view.js'

describe('#areaQuery', () => {
  test('reads the area at its address, the area page’s copy and the experiments', () => {
    expect(areaQuery('made-up-sequence')).toEqual({
      path: '/area/made-up-sequence',
      items: ['page/area-page'],
      kinds: ['experiment']
    })
  })
})

describe('#areaView', () => {
  test('titles and describes the page from the area', () => {
    const view = areaView(madeUpAreaView('made-up-sequence'))

    expect(view.meta).toEqual({
      title: 'Made-up sequence / Made-up hub',
      description: 'A made-up standfirst. And a second paragraph.'
    })
    expect(view.current).toBe('made-up-sequence')
  })

  test('colours the page, and adds a class for each of its looks', () => {
    const content = madeUpAreaView('made-up-themes')
    content.page.data.looks = ['hero-large', 'made-up-look']

    expect(areaView(content).pageClass).toBe(
      'curated-area colour-wash-yellow look-hero-large look-made-up-look'
    )
    expect(areaView(madeUpAreaView('made-up-sequence')).pageClass).toBe(
      'curated-area colour-wash-coral'
    )
  })

  test('names the areas either side, in the areas’ order', () => {
    const first = areaView(madeUpAreaView('made-up-sequence'))
    const last = areaView(madeUpAreaView('made-up-themes'))

    expect(first.previous).toBeUndefined()
    expect(first.next).toEqual({
      key: 'made-up-themes',
      name: 'Made-up themes'
    })
    expect(last.previous).toEqual({
      key: 'made-up-sequence',
      name: 'Made-up sequence'
    })
    expect(last.next).toBeUndefined()
  })
})
