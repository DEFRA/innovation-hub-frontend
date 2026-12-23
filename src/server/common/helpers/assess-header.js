/** Where the assess pages' header links go, in order. */
const links = [
  '/#experiments',
  '/assess/teams',
  '/assess/missions',
  '/assess/themes',
  '/assess/personas',
  '/challenges',
  '/publication'
]

/**
 * The header the assess pages share, from the `assess-navigation` page item: its wordmark and its
 * links, with the link to `current` marked as the page itself.
 */
export function assessHeader(navigation, current) {
  const { text } = navigation.data
  if (text.navLinkTexts.length !== links.length) {
    throw new Error(
      `The assess navigation needs ${links.length} link texts, not ${text.navLinkTexts.length}`
    )
  }

  return {
    text: {
      headerWordmark: text.wordmarkText,
      headerHomeLabel: text.wordmarkAriaLabel,
      navLabel: text.navAriaLabel
    },
    links: links.map((href, index) => ({
      href,
      text: text.navLinkTexts[index],
      current: href === current
    }))
  }
}
