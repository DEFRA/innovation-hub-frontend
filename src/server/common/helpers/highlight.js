/**
 * A sentence split around the phrases to highlight, in the order they appear, for a template to
 * wrap each highlighted part in <mark>. A phrase the sentence does not hold, in that order, throws:
 * the content's checks keep each highlight inside its sentence.
 */
export function highlightParts(sentence, phrases) {
  const parts = []
  let rest = sentence
  for (const phrase of phrases) {
    const at = rest.indexOf(phrase)
    if (at < 0) {
      throw new Error(`The highlight "${phrase}" is not in its sentence`)
    }
    if (at > 0) parts.push({ text: rest.slice(0, at) })
    parts.push({ text: phrase, mark: true })
    rest = rest.slice(at + phrase.length)
  }
  if (rest) parts.push({ text: rest })
  return parts
}
