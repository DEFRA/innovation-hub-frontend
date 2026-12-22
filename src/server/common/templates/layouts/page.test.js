import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'

const render = (blocks) =>
  nunjucksEnvironment.renderString(
    `{% extends "layouts/page.njk" %}${blocks}`,
    {
      pageTitle: 'A made-up page',
      serviceName: 'A made-up service',
      serviceUrl: '/',
      getAssetPath: (asset) => `/public/${asset}`
    }
  )

const stylesheets = (html) =>
  [...html.matchAll(/<link href="([^"]+)" rel="stylesheet">/g)].map(
    ([, href]) => href
  )

describe('#page layout', () => {
  test("links the site's stylesheet, and the noscript sheet last", () => {
    expect(stylesheets(render(''))).toEqual([
      '/public/src/client/stylesheets/application.scss',
      '/public/src/client/stylesheets/noscript.scss'
    ])
  })

  test('links the noscript sheet inside <noscript>, so only readers without JavaScript load it', () => {
    expect(render('')).toContain(
      '<noscript><link href="/public/src/client/stylesheets/noscript.scss" rel="stylesheet"></noscript>'
    )
  })

  test("links a page's own stylesheet after the site's", () => {
    const html = render(
      `{% block stylesheets %}<link href="{{ getAssetPath('src/client/stylesheets/publication.scss') }}" rel="stylesheet">{% endblock %}`
    )

    expect(stylesheets(html)).toEqual([
      '/public/src/client/stylesheets/application.scss',
      '/public/src/client/stylesheets/publication.scss',
      '/public/src/client/stylesheets/noscript.scss'
    ])
  })
})
