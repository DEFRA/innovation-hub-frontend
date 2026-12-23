import { siteContext } from '#/server/common/helpers/site.js'

/** What the workshop reads, with the shared parts (spec 003 research R2). */
export const workshopQuery = {
  path: '/workshop',
  kinds: ['originalExperiment']
}

// The copy the workshop module uses, which the page gives it as data-text-* attributes
const moduleText = [
  'statusSharedSnapshot',
  'statusRestored',
  'statusAutoSave',
  'statusLoadFailed',
  'statusSaved',
  'statusSavingUnavailable',
  'statusShareTooLong',
  'statusPreviewLinkCopied',
  'statusSnapshotLinkCopied',
  'statusCopyManually',
  'confirmReplaceWithSnapshot',
  'noNotesCaptured',
  'downloadFileName',
  'downloadDefaultTitle',
  'downloadFacilitatorLine',
  'downloadExperimentLine'
]

/** statusSaved becomes text-status-saved, which the module reads back as textStatusSaved. */
const attributeName = (name) =>
  `text-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`

/** The workshop page's context, from content read with `withSite(workshopQuery)`. */
export function workshopView(content) {
  const site = siteContext(content)
  const { page } = content
  const { text } = page.data
  const wordNotes = page.data.media.wordNotes

  return {
    site,
    meta: { title: text.pageTitle, description: text.pageDescription },
    text,
    moduleText: moduleText.map((name) => {
      if (text[name] === undefined) {
        throw new Error(`The workshop page has no copy for ${name}`)
      }
      return { attribute: attributeName(name), value: text[name] }
    }),
    wordNotes: {
      href: page.media[wordNotes],
      fileName: wordNotes.split('/').at(-1)
    },
    ideas: content.kinds.originalExperiment.map((idea) => ({
      number: idea.data.id,
      slug: idea.key,
      title: idea.data.title,
      proposition: idea.data.proposition,
      horizon: idea.data.horizon,
      colour: idea.data.cardColour,
      illustration: idea.media[idea.data.illustration]
    }))
  }
}
