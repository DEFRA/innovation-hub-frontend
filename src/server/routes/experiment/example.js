import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { ideaNumber } from '#/config/nunjucks/filters/idea-number.js'

/**
 * What an experiment's example section shows (section 05), by its `exampleStyle` (research R4):
 * its own scene, or each perspective's, on a canvas (`canvas`, or `canvas-farming` with each
 * perspective's farming example from the original with its number); the original experiment's
 * example (`original`), or its example in each domain as tabs (`domains`); or its own scene as a
 * narrative (`scene`).
 *
 * Every tab's panel is in the page, those not selected `hidden`; the tabs script switches them,
 * and the noscript stylesheet shows them one after another (research R7).
 */

// The domains an original experiment's example can be written for, in the order of their tabs,
// each with the name of its tab's copy
const domainTabs = [
  ['farming', 'domainTabFarming'],
  ['wce', 'domainTabWaste'],
  ['trade', 'domainTabTrade']
]

/** The original experiment with an experiment's number, whose example its page can show. */
export function originalOf(content, id) {
  const original = content.kinds.originalExperiment.find(
    ({ data }) => data.id === id
  )
  if (!original) {
    throw new Error(`No original experiment has the number ${id}`)
  }
  return original
}

/** A video of the experiment's, with its files' addresses and, if narrated, its words. */
function videoOf(video, media) {
  return (
    video && {
      src: media[video.media],
      poster: video.poster && media[video.poster],
      captions: video.captions && media[video.captions],
      narration: video.narration,
      placement: video.placement
    }
  )
}

/** A flow of steps drawn from text, numbered, the last one the result. */
function flowOf(diagram, illustration) {
  return {
    caption: diagram.caption,
    description: diagram.description,
    steps: diagram.steps.map((step, index) => ({
      number: ideaNumber(index + 1),
      text: step,
      detail: diagram.stepDetails?.[index],
      result: index === diagram.steps.length - 1
    })),
    illustration
  }
}

/** The tabs for the panels, the first selected unless another is named, ids from `prefix`. */
function tabsFor(panels, prefix, selected = panels[0]?.key) {
  return panels.map((panel) => ({
    ...panel,
    tabId: `${prefix}-${panel.key}`,
    panelId: `${prefix}-panel-${panel.key}`,
    selected: panel.key === selected
  }))
}

function canvasOf(experiment, content, text) {
  const { id, title, example, exampleStyle } = experiment.data
  const { media } = experiment
  const variants = example.variants ?? []
  const illustrationAlt = fillPlaceholders(text.exampleIllustrationTitle, {
    experimentTitle: title
  })

  // Each perspective's scene, and with canvas-farming the farming example of the original
  // with its number, with what it would achieve
  const sceneOf = (variant) => {
    if (exampleStyle !== 'canvas-farming') {
      return { blocks: variant?.scene ?? example.scene, media }
    }
    const original = originalOf(content, variant?.id ?? id)
    const farming = original.data.domainExpressions?.expressions.farming
    if (!farming) {
      throw new Error(
        `Original experiment ${original.data.id} has no farming example`
      )
    }
    return {
      blocks: farming.example,
      media: original.media,
      value: farming.domainValue
    }
  }

  // An example linking to an experiment with no page, such as a hidden card, has no link
  const linkTo = (idea) => {
    const linked = content.kinds.experiment.find(({ data }) => data.id === idea)
    if (!linked) {
      return undefined
    }
    return {
      href: `/experiment/${linked.key}`,
      text: fillPlaceholders(text.openLinkedExperiment, {
        experimentNumber: ideaNumber(idea)
      })
    }
  }

  const panels =
    variants.length > 0
      ? tabsFor(
          variants.map((variant) => ({
            key: variant.id,
            label: variant.label,
            variant
          })),
          `variant-${id}`
        )
      : [{ key: id, selected: true, panelId: `variant-panel-${id}` }]

  return {
    tabs: variants.length > 1 ? panels : undefined,
    tabsAfterDrawing: Boolean(example.tabsAfterDrawing),
    drawing: example.drawing,
    screens: example.screens,
    // A flow diagram for each panel, unless the canvas draws one by name
    flows: example.drawing
      ? []
      : panels
          .map(({ variant, panelId, selected }) => {
            const diagram = variant?.diagram ?? example.diagram
            const illustration =
              media[variant?.illustration ?? example.illustration]
            return (
              diagram && {
                ...flowOf(diagram, { src: illustration, alt: illustrationAlt }),
                panelId,
                selected
              }
            )
          })
          .filter(Boolean),
    scenes: panels.map(({ variant, panelId, tabId, selected }) => ({
      ...sceneOf(variant),
      panelId,
      tabId: variants.length > 1 ? tabId : undefined,
      label: variants.length > 1 ? variant.label : undefined,
      selected,
      link: variant?.linksTo && linkTo(variant.linksTo)
    }))
  }
}

/** The example section's content, from the experiment and the content read with it. */
export function exampleOf(experiment, content, text) {
  const { id, exampleStyle: style, example } = experiment.data
  const frame = {
    above: example.diagramAbove,
    below: example.diagramBelow,
    unframed: Boolean(example.unframed)
  }
  const video = videoOf(example.video, experiment.media)

  if (style === 'scene') {
    // The scene as a narrative, with any video last
    return {
      style,
      frame,
      narrative: { blocks: example.scene, media: experiment.media },
      video
    }
  }

  if (style === 'original' || style === 'domains') {
    // The original's own prose holds any video it shows
    const original = originalOf(content, id)
    if (style === 'original') {
      return {
        style,
        frame,
        narrative: { blocks: original.data.example, media: original.media }
      }
    }
    const { defaultDomain, expressions } = original.data.domainExpressions
    const available = domainTabs.filter(([key]) => expressions[key])
    const selected = expressions[defaultDomain]
      ? defaultDomain
      : available[0][0]
    return {
      style,
      frame,
      media: original.media,
      domains: tabsFor(
        available.map(([key, copy]) => ({
          key,
          label: text[copy],
          blocks: expressions[key].example,
          value: expressions[key].domainValue
        })),
        `domain-${id}`,
        selected
      )
    }
  }

  return {
    style,
    frame,
    canvas: canvasOf(experiment, content, text),
    video
  }
}
