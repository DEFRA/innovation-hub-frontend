/**
 * Copy split at its `{{name}}` placeholders, for a template that puts markup in their place, such
 * as a link: [{ text: 'Part of ' }, { name: 'idea' }, { text: '.' }]. Without markup to put in,
 * fillPlaceholders is simpler.
 */
export function placeholderParts(text) {
  return text
    .split(/\{\{(\w+)\}\}/)
    .map((part, index) => (index % 2 ? { name: part } : { text: part }))
    .filter((part) => part.name || part.text)
}
