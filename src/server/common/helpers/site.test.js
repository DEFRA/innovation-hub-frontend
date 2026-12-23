import { siteContext, withSite } from './site.js'

// Made-up content, as the backend's content view gives it
const content = {
  items: {
    'page/layout': {
      data: {
        text: { footerText: 'A made-up footer' },
        media: { favicon: 'media/made-up.svg' }
      },
      media: { 'media/made-up.svg': '/media/aaa.svg' }
    },
    'pack/pack': {
      data: {
        navigation: [
          { area: 'second', label: 'The second' },
          { area: 'first', label: 'The first' }
        ]
      }
    }
  },
  kinds: {
    area: [
      { key: 'first', data: { number: '01' } },
      { key: 'second', data: { number: '02' } }
    ]
  }
}

describe('#withSite', () => {
  test('adds the layout, the pack and the areas to what a page reads', () => {
    expect(
      withSite({ path: '/about', items: ['page/about'], kinds: ['area'] })
    ).toEqual({
      path: '/about',
      items: ['page/layout', 'pack/pack', 'page/about'],
      kinds: ['area']
    })
  })

  test('reads only the shared parts for a page that names nothing', () => {
    expect(withSite()).toEqual({
      path: undefined,
      items: ['page/layout', 'pack/pack'],
      kinds: ['area']
    })
  })
})

describe('#siteContext', () => {
  test('gives the layout copy, the favicon address and the navigation in the pack’s order', () => {
    expect(siteContext(content)).toEqual({
      text: { footerText: 'A made-up footer' },
      favicon: '/media/aaa.svg',
      navigation: [
        { key: 'second', number: '02', label: 'The second' },
        { key: 'first', number: '01', label: 'The first' }
      ]
    })
  })

  test('fails when the navigation names an area the version lacks', () => {
    expect(() =>
      siteContext({ ...content, kinds: { area: content.kinds.area.slice(1) } })
    ).toThrow("The pack's navigation names a missing area: first")
  })
})
