import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { siteContext } from '#/server/common/helpers/site.js'
import { compositions } from './compositions.js'

/** What an area's page reads, with the shared parts (spec 003 research R2). */
export function areaQuery(id) {
  return {
    path: `/area/${id}`,
    items: ['page/area-page'],
    kinds: ['experiment']
  }
}

/** The words of prose, without its formatting: for a page's description. */
function plainText(blocks) {
  return blocks
    .filter((block) => block.type === 'paragraph')
    .map((block) =>
      block.content
        .flatMap((run) => (run.link ? run.content : [run]))
        .map((run) => run.text)
        .join('')
    )
    .join(' ')
}

const neighbour = (area) => area && { key: area.key, name: area.data.name }

/**
 * An area's page, from content read with `withSite(areaQuery(id))`: the shared parts, and what
 * its template lays out.
 */
export function areaView(content) {
  const site = siteContext(content)
  const area = content.page
  const text = content.items['page/area-page'].data.text
  const areas = content.kinds.area
  const index = areas.findIndex(({ key }) => key === area.key)

  return {
    site,
    meta: {
      title: fillPlaceholders(text.metaTitle, { areaName: area.data.name }),
      description: plainText(area.data.standfirst)
    },
    current: area.key,
    pageClass: [
      'curated-area',
      `colour-wash-${area.data.colour}`,
      ...(area.data.looks ?? []).map((look) => `look-${look}`)
    ].join(' '),
    text,
    area: { key: area.key, ...area.data },
    previous: neighbour(areas[index - 1]),
    next: neighbour(areas[index + 1]),
    composition: compositions[area.data.template]?.(area, content)
  }
}
