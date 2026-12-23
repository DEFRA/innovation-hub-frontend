/**
 * What every page of the pack shares: the `layout` page item's copy and favicon, and the curated
 * header's area links, numbered and labelled as the pack lists them. A page reads these with its
 * own content, in the same call.
 */
export function withSite({ path, items = [], kinds = [] } = {}) {
  return {
    path,
    items: [...new Set(['page/layout', 'pack/pack', ...items])],
    kinds: [...new Set(['area', ...kinds])]
  }
}

/** The shared parts of the page, from content read with `withSite`. */
export function siteContext(content) {
  const layout = content.items['page/layout']
  const pack = content.items['pack/pack']
  const areas = new Map(content.kinds.area.map((area) => [area.key, area]))

  return {
    text: layout.data.text,
    favicon: layout.media[layout.data.media.favicon],
    navigation: pack.data.navigation.map(({ area, label }) => {
      if (!areas.has(area)) {
        throw new Error(`The pack's navigation names a missing area: ${area}`)
      }
      return { key: area, number: areas.get(area).data.number, label }
    })
  }
}
