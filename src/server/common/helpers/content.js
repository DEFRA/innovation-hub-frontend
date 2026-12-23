import Boom from '@hapi/boom'

import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { isSafeRedirect } from '#/server/common/helpers/is-safe-redirect.js'

/**
 * Reads what one page shows, in one call to the backend, so every part comes from the same
 * content version (spec 003 research R2). A page asks for its address (`path`), the items it
 * names (`items`, each `kind/key`) and the kinds it lists whole (`kinds`), and reads as the
 * signed-in reader.
 *
 * Answers the content, or `{ redirectTo }` when the address is an old one. A missing address is
 * not found; a named item the version lacks, or any other answer, is a bad gateway. Errors name
 * statuses and keys, never copy.
 *
 * `from` is the backend's view to read: a card's preview reads its own, in the same shape, and
 * as what a person may not see is not there for them, `refusedIsNotFound` answers its refusal as
 * not found. A page's own refusal is a fault, so stays a bad gateway.
 */
export async function readContent(
  request,
  { path, items = [], kinds = [] },
  { from = '/content/view', refusedIsNotFound = false } = {}
) {
  const query = new URLSearchParams()
  if (path !== undefined) query.append('path', path)
  for (const item of items) query.append('item', item)
  for (const kind of kinds) query.append('kind', kind)

  const { statusCode, payload } = await getBackendClient().get(
    `${from}?${query}`,
    { userToken: request.auth.artifacts.accessToken }
  )

  if (statusCode === 404 || (refusedIsNotFound && statusCode === 403)) {
    throw Boom.notFound()
  }

  if (statusCode !== 200) {
    throw Boom.badGateway(
      `The backend did not give the page's content: ${statusCode}`
    )
  }

  if (payload.redirectTo !== undefined) {
    if (!isSafeRedirect(payload.redirectTo)) {
      throw Boom.badGateway('The backend gave an old address an unsafe target')
    }
    return { redirectTo: payload.redirectTo }
  }

  const missing = items.filter((item) => !(item in payload.items))
  if (missing.length > 0) {
    throw Boom.badGateway(
      `The content version has no ${missing.join(', ')}: ${payload.version.id}`
    )
  }

  return payload
}

/**
 * Shows a page from its content: reads it, sends an old address on to its current one with a
 * 301, and otherwise renders what `render` gives for the content.
 */
export async function contentPage(request, h, query, render) {
  const content = await readContent(request, query)

  if (content.redirectTo !== undefined) {
    return h.redirect(content.redirectTo).permanent()
  }

  return render(content)
}
