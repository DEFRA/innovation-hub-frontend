import { statusCodes } from '../constants/status-codes.js'
import { readContent } from './content.js'
import { siteContext, withSite } from './site.js'

function statusCodeMessage(statusCode) {
  switch (statusCode) {
    case statusCodes.notFound:
      return 'Page not found'
    case statusCodes.forbidden:
      return 'Forbidden'
    case statusCodes.unauthorized:
      return 'Unauthorized'
    case statusCodes.badRequest:
      return 'Bad Request'
    default:
      return 'Something went wrong'
  }
}

/**
 * The pack's own "Page not found" page, in its layout and with its copy, for a signed-in reader.
 * Null when the copy cannot be read, so the plain error page shows instead.
 */
async function packNotFound(request, h) {
  try {
    const site = siteContext(await readContent(request, withSite()))
    return h
      .view('error/not-found', {
        site,
        meta: { title: site.text.notFoundTitle },
        mainClass: 'statement',
        text: site.text
      })
      .code(statusCodes.notFound)
  } catch (error) {
    request.logger.warn(
      `The not-found page's copy could not be read: ${error.message}`
    )
    return null
  }
}

export async function catchAll(request, h) {
  const { response } = request

  if (!('isBoom' in response)) {
    return h.continue
  }

  const statusCode = response.output.statusCode

  // Everyone who reaches a missing page has signed in, except at the few open addresses
  if (statusCode === statusCodes.notFound && request.auth?.isAuthenticated) {
    const page = await packNotFound(request, h)
    if (page) return page
  }

  const errorMessage = statusCodeMessage(statusCode)

  if (statusCode >= statusCodes.internalServerError) {
    request.logger.error(response?.stack)
  }

  return h
    .view('error/index', {
      pageTitle: errorMessage,
      heading: statusCode,
      message: errorMessage
    })
    .code(statusCode)
}
