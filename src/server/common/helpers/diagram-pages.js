/**
 * The page items the diagrams the site draws take their words from. A page that can show any of
 * them reads them all, as it learns which it shows only from its content.
 */
export const diagramPages = [
  'diagram-assembly-line',
  'diagram-delivery-passport',
  'diagram-evidence-stack',
  'diagram-inquiry-stack',
  'diagram-know-before-team',
  'diagram-know-before-you-build',
  'diagram-living-land-shift',
  'diagram-prevent-reconcile',
  'diagram-prevent-reconcile-shift',
  'diagram-proactive-funding'
]

/** The diagram page items' data, by key, from content read with them. */
export const diagramsOf = (content) =>
  Object.fromEntries(
    diagramPages.map((key) => [key, content.items[`page/${key}`].data])
  )
