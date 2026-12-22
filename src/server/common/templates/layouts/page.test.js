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
  test("links only the site's stylesheet by default", () => {
    expect(stylesheets(render(''))).toEqual([
      '/public/src/client/stylesheets/application.scss'
    ])
  })

  test("links a page's own stylesheet after the site's", () => {
    const html = render(
      `{% block stylesheets %}<link href="{{ getAssetPath('src/client/stylesheets/publication.scss') }}" rel="stylesheet">{% endblock %}`
    )

    expect(stylesheets(html)).toEqual([
      '/public/src/client/stylesheets/application.scss',
      '/public/src/client/stylesheets/publication.scss'
    ])
  })
})
