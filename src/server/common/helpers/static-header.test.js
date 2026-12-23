import { staticHeader } from './static-header.js'

const text = {
  headerWordmark: 'Made-up pack',
  headerHomeLabel: 'Made-up pack home',
  navLabel: 'Made-up navigation',
  navLinkTexts: ['Ideas', 'Assess', 'Challenges', 'Export']
}

test('gives the wordmark and the four links, none marked as the page', () => {
  expect(staticHeader(text)).toEqual({
    text: {
      headerWordmark: 'Made-up pack',
      headerHomeLabel: 'Made-up pack home',
      navLabel: 'Made-up navigation'
    },
    links: [
      { href: '/#experiments', text: 'Ideas', current: false },
      { href: '/assess', text: 'Assess', current: false },
      { href: '/challenges', text: 'Challenges', current: false },
      { href: '/publication', text: 'Export', current: false }
    ]
  })
})

test('takes other links, such as the style guide’s own', () => {
  const header = staticHeader(
    { ...text, navLinkTexts: [...text.navLinkTexts, 'Guide'] },
    ['/a', '/b', '/c', '/d', '/guide']
  )

  expect(header.links.at(-1)).toEqual({
    href: '/guide',
    text: 'Guide',
    current: false
  })
})

test('refuses copy with the wrong number of link texts', () => {
  expect(() => staticHeader({ ...text, navLinkTexts: ['One'] })).toThrow(
    'needs 4 link texts, not 1'
  )
})
