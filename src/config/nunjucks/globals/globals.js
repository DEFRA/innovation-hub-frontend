// Values exported here are available in every template.

/** Stops rendering with an error, for a template that meets something it cannot show. */
export function fail(message) {
  throw new Error(message)
}
