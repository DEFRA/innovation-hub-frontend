/** Where the about and challenges pages' header links go, in order. */
const links = ['/#experiments', '/assess', '/challenges', '/publication']

/**
 * The header the about and challenges pages share, from the page's own copy: its wordmark and its
 * links. Today's pages mark none of the links as the current page, so neither does this.
 */
export function staticHeader(text) {
  if (text.navLinkTexts.length !== links.length) {
    throw new Error(
      `The page's header needs ${links.length} link texts, not ${text.navLinkTexts.length}`
    )
  }
  return {
    text: {
      headerWordmark: text.headerWordmark,
      headerHomeLabel: text.headerHomeLabel,
      navLabel: text.navLabel
    },
    links: links.map((href, index) => ({
      href,
      text: text.navLinkTexts[index],
      current: false
    }))
  }
}
