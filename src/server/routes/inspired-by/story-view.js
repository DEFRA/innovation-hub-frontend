import Boom from '@hapi/boom'

import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { siteContext } from '#/server/common/helpers/site.js'

/**
 * What a part of a person's story reads, by its address (spec 003 research R2). Each part has its
 * own address, /inspired-by/<person> for the first and /inspired-by/<person>/<part> after, so an
 * address with no part, such as /<person>/1, is not found.
 */
export function storyQuery(path) {
  return {
    path,
    items: ['page/story-page'],
    kinds: ['personStory', 'inspirationPerson']
  }
}

const partOf = (story) => story.data.part ?? 1

// made-up-sheet → MadeUpSheet
const pascalCase = (key) =>
  key
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')

/**
 * A part of a person's story, from content read with `withSite(storyQuery(path))`: the poster for
 * its layout, and the pager to the person's other parts.
 */
export function storyView(content) {
  const story = content.page
  // Only a story's address is a story page
  if (story.kind !== 'personStory') {
    throw Boom.notFound()
  }
  const text = content.items['page/story-page'].data.text
  const person = content.kinds.inspirationPerson.find(
    ({ key }) => key === story.data.person
  )
  const name = person?.data.name ?? story.data.person
  const part = partOf(story)
  const parts = content.kinds.personStory
    .filter(({ data }) => data.person === story.data.person)
    .toSorted((a, b) => partOf(a) - partOf(b))
  const values = { personName: name, part, partCount: parts.length }
  const hasParts = parts.length > 1

  return {
    site: siteContext(content),
    meta: {
      title: fillPlaceholders(
        hasParts ? text.metaTitleWithParts : text.metaTitle,
        values
      ),
      description:
        story.data.need ??
        fillPlaceholders(text.metaDescriptionFallback, values)
    },
    mainClass: 'curated-pack story-page',
    // Moving between parts keeps the reader's place on the poster
    mainModule: hasParts ? 'story-part-scroll' : undefined,
    text,
    name,
    story: {
      ...story.data,
      // Each poster's positions: .story-<person> for part 1, .story-<person>-<part> after
      posterClass: `story-${story.data.person}${part === 1 ? '' : `-${part}`}`,
      label: fillPlaceholders(
        hasParts ? text.posterLabelWithParts : text.posterLabel,
        values
      ),
      media: story.media,
      // The artwork the poster draws besides its images, by name
      art: Object.fromEntries(
        Object.entries(story.data.artwork ?? {}).map(([name, path]) => [
          name,
          story.media[path]
        ])
      ),
      // Each system's arrow on the systems poster is its own artwork, named for it
      ...(story.data.tools && {
        tools: story.data.tools.map((tool) => ({
          ...tool,
          arrowArt: `arrow${pascalCase(tool.id)}`
        }))
      })
    },
    pager: hasParts && {
      label: fillPlaceholders(text.pagerLabel, values),
      parts: parts.map((each) => ({
        number: partOf(each),
        href: each.path,
        current: partOf(each) === part,
        label: fillPlaceholders(text.pagerPartLabel, {
          partNumber: partOf(each),
          partCount: parts.length
        })
      }))
    }
  }
}
