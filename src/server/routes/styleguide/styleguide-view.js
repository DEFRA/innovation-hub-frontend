import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { ideaNumber } from '#/config/nunjucks/filters/idea-number.js'
import { siteContext } from '#/server/common/helpers/site.js'
import {
  staticHeader,
  staticHeaderLinks
} from '#/server/common/helpers/static-header.js'
import { tones } from '#/server/common/helpers/style-tokens.js'

/** What the page reads, with the shared parts (spec 003 research R2). */
export const styleguideQuery = {
  path: '/styleguide',
  kinds: ['originalExperiment', 'capability']
}

/** The sections' anchors, in the order of the copy's section titles. */
const sectionIds = [
  'colour',
  'typography',
  'space',
  'elevation',
  'components',
  'curated-detail',
  'illustration',
  'motion',
  'accessibility'
]

// What the stylesheet has a rule for: today's page set these inline (research R5)
const coreChips = ['background', 'foreground', 'muted', 'line']
const spaceSteps = ['xs', 'sm', 'md', 'lg', 'xl', '2xl']
const typeSpecimenCount = 9
const elevationCount = 4

function within(list, value, what) {
  if (!list.includes(value)) {
    throw new RangeError(`The style guide has no ${what} called ${value}`)
  }
  return value
}

function upTo(count, items, what) {
  if (items.length > count) {
    throw new RangeError(
      `The style guide has room for ${count} ${what}, not ${items.length}`
    )
  }
  return items
}

/** The site's card and wash colour classes, which set the background. */
function colourClass(name) {
  return `colour-${within(tones, name, 'colour')}`
}

/** An original idea's card, as today's experiment card shows it. */
function card(idea, text) {
  const { data } = idea
  const number = ideaNumber(data.id)
  return {
    href: `/experiment/${idea.key}`,
    number,
    variant: data.cardVariant,
    colour: colourClass(data.cardColour),
    dreamBig: data.primaryTags.includes(text.dreamBigTag),
    label: fillPlaceholders(text.cardLinkLabel, { number, title: data.title }),
    kicker: fillPlaceholders(text.cardKicker, { number }),
    title: data.title,
    whatIf: data.whatIf,
    proposition: data.proposition,
    tags: data.primaryTags,
    horizon: data.horizon,
    illustration: idea.media[data.illustration]
  }
}

/** Every illustration the original ideas use, once each, by name. */
function illustrations(ideas) {
  const byName = new Map(
    ideas.map((idea) => [
      idea.data.illustration
        .split('/')
        .pop()
        .replace(/\.svg$/, ''),
      idea.media[idea.data.illustration]
    ])
  )
  return [...byName]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, src]) => ({ name, src }))
}

/** The style guide's context, from content read with `withSite(styleguideQuery)`. */
export function styleguideView(content) {
  const { text, prose } = content.page.data
  const ideas = content.kinds.originalExperiment
  const ideaByKey = new Map(ideas.map((idea) => [idea.key, idea]))
  const [standard, dreamBig] = text.cardSpecimenKeys.map((key) => {
    if (!ideaByKey.has(key)) {
      throw new Error(`The style guide's card ${key} is not an original idea`)
    }
    return card(ideaByKey.get(key), text)
  })
  const capabilities = content.kinds.capability.map(({ data }) => data.name)

  return {
    site: siteContext(content),
    meta: { title: text.metaTitle, description: text.metaDescription },
    pageClass: 'sg-page',
    header: staticHeader(text, [...staticHeaderLinks, '/styleguide']),
    text,
    prose,
    values: { capabilityCount: capabilities.length },
    sections: text.sectionTitles.map((title, index) => ({
      id: sectionIds[index],
      number: text.sectionNumbers[index],
      title
    })),
    coreColours: text.coreColourTokens.map((token, index) => ({
      token,
      value: text.coreColourValues[index],
      role: text.coreColourRoles[index],
      chip: `sg-chip-${within(coreChips, token.replace(/^--/, ''), 'core colour')}`
    })),
    palette: text.paletteTokens.map((token, index) => ({
      token: fillPlaceholders(text.paletteTokenText, { token }),
      value: text.paletteValues[index],
      className: fillPlaceholders(text.paletteClassText, { token }),
      chip: colourClass(token)
    })),
    typeSpecimens: upTo(
      typeSpecimenCount,
      text.typeSpecimenLabels,
      'type specimens'
    ).map((label, index) => ({
      label,
      sample: text.typeSpecimenSamples[index],
      specimen: `sg-specimen-${index + 1}`
    })),
    spacing: text.spacingTokens.map((token, index) => ({
      label: text.spacingLabels[index],
      bar: `sg-space-${within(spaceSteps, text.spacingLabels[index], 'spacing step')}`,
      tooltip: fillPlaceholders(text.spacingTooltip, {
        token,
        value: text.spacingValues[index]
      })
    })),
    borders: text.borderWeights.map((weight, index) => ({
      weight,
      use: text.borderUses[index]
    })),
    elevations: upTo(elevationCount, text.elevationLabels, 'elevations').map(
      (label, index) => ({
        label,
        detail: text.elevationDetails[index],
        shadow: `sg-shadow-${index + 1}`
      })
    ),
    cards: { standard, dreamBig },
    capabilityStrip: {
      label: fillPlaceholders(text.capabilityStripLabel, {
        capabilities: text.capabilityDemo.join(text.capabilityJoin)
      }),
      capabilities: capabilities.map((name) => ({
        name,
        active: text.capabilityDemo.includes(name)
      }))
    },
    anatomy: text.anatomyNumbers.map((number, index) => ({
      number,
      title: text.anatomyTitles[index],
      field: text.anatomyFields[index]
    })),
    washes: text.washAreaNames.map((name, index) => ({
      name,
      token: fillPlaceholders(text.washTokenText, {
        colour: text.washColours[index]
      }),
      chip: colourClass(text.washColours[index])
    })),
    illustrations: illustrations(ideas),
    motion: text.motionNames.map((name, index) => ({
      name,
      timing: text.motionTimings[index],
      detail: text.motionDetails[index]
    }))
  }
}
