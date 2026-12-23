/**
 * Fills the `{{name}}` placeholders copy may hold, such as a scene's `{{currentYear}}`, from the
 * values given. A placeholder with no value is an error, so a page never shows one unfilled.
 */
export function fillPlaceholders(text, values = {}) {
  return text.replace(/\{\{(\w+)\}\}/g, (placeholder, name) => {
    if (values[name] === undefined || values[name] === null) {
      throw new Error(`No value for ${placeholder}`)
    }
    return String(values[name])
  })
}
