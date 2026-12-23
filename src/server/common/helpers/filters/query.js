/**
 * Reading a filtered view's query parameters (contracts/routes.md "Query parameters"). Every
 * parameter is optional: an unknown value is ignored, a repeated one takes the first, and a search
 * is cut to 100 characters.
 */

const searchLength = 100

/** The first of a parameter's values: hapi gives a repeated parameter as a list. */
export function firstOf(value) {
  return Array.isArray(value) ? value[0] : value
}

/** The value chosen, if it is one of `keys`; otherwise none. */
export function chosen(value, keys) {
  const first = firstOf(value)
  return keys.includes(first) ? first : undefined
}

/** The search typed, cut to 100 characters, or an empty search. */
export function search(value) {
  const first = firstOf(value)
  return typeof first === 'string' ? first.slice(0, searchLength) : ''
}
