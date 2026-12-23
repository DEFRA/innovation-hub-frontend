import { load } from 'cheerio'

import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'

// Made-up shared parts, as siteContext gives them
const site = {
  text: {
    skipLinkText: 'Skip to the made-up content',
    headerWordmark: 'Made-up hub',
    headerHomeLabel: 'Made-up hub home',
    menuButtonText: 'Made-up menu',
    menuButtonCloseText: 'Made-up close',
    navLabel: 'Made-up areas',
    navStoriesLinkText: 'Made-up stories',
    navInvestmentLinkText: 'How it was made up',
    footerText: 'A made-up footer'
  },
  favicon: '/media/aaa.svg',
  navigation: [
    { key: 'first', number: '01', label: 'The first' },
    { key: 'second', number: '02', label: 'The second' }
  ]
}

const meta = {
  title: 'A made-up page / Made-up hub',
  description: 'A made-up description'
}

const staticHeader = {
  text: {
    headerWordmark: 'Made-up hub',
    headerHomeLabel: 'Made-up hub home',
    navLabel: 'Made-up navigation'
  },
  links: [
    { href: '/assess', text: 'Made-up assess' },
    { href: '/challenges', text: 'Made-up challenges' }
  ]
}

function render(layout, context = {}) {
  const html = nunjucksEnvironment.renderString(
    `{% extends "layouts/${layout}.njk" %}{% block content %}<p>Made-up content</p>{% endblock %}`,
    {
      site,
      meta,
      header: staticHeader,
      getAssetPath: (asset) => `/public/${asset}`,
      ...context
    }
  )
  return { html, $: load(html) }
}

describe.each([
  ['curated', 'a page with the curated header'],
  ['static', 'a page with the static header'],
  ['bare', 'a page with no header'],
  ['publication', 'the printable pack']
])('The %s layout, for %s', (layout) => {
  const { html, $ } = render(layout)
  const body = html.slice(html.indexOf('<body'))

  test('starts the body with the skip link to main', () => {
    expect(body.match(/<a [^>]*>/)[0]).toBe(
      '<a class="skip-link" href="#main-content">'
    )
    expect($('.skip-link').text()).toBe('Skip to the made-up content')
  })

  test('has one main, the skip link’s target, holding the page', () => {
    expect($('main')).toHaveLength(1)
    expect(body).toMatch(/<main id="main-content" tabindex="-1"/)
    expect($('main p').text()).toBe('Made-up content')
  })

  test('keeps any site header outside main', () => {
    expect($('main .site-header')).toHaveLength(0)
  })

  test('takes its title, description and favicon from the content', () => {
    expect($('title').text()).toBe('A made-up page / Made-up hub')
    expect($('meta[name="description"]').attr('content')).toBe(
      'A made-up description'
    )
    expect($('link[rel="icon"]').attr('href')).toBe('/media/aaa.svg')
  })

  test('ends with the footer, after main', () => {
    expect($('footer.site-footer p').text()).toBe('A made-up footer')
    expect(body.indexOf('site-footer')).toBeGreaterThan(body.indexOf('</main>'))
  })

  test('starts the tooltip dismissal on every page', () => {
    expect($('body').attr('data-module')).toBe('dismiss-tooltips')
  })

  test('has no inline styles or scripts', () => {
    expect($('[style]')).toHaveLength(0)
    expect($('style')).toHaveLength(0)
    expect($('script:not([src])')).toHaveLength(0)
  })
})

describe('The curated layout', () => {
  test('wraps the header and main in the curated pack, with the page’s classes', () => {
    const { $ } = render('curated', {
      pageClass: 'curated-area look-made-up',
      mainClass: 'statement'
    })

    expect($('body > div').attr('class')).toBe(
      'curated-pack curated-area look-made-up'
    )
    expect($('.curated-pack > header.site-header.curated-header')).toHaveLength(
      1
    )
    expect($('main').attr('class')).toBe('statement')
  })

  test('numbers the area links in the pack’s order, then the stories and how we got here', () => {
    const { $ } = render('curated')
    const links = $('nav#area-navigation a')
      .map((_i, el) => ({
        href: $(el).attr('href'),
        text: $(el).text()
      }))
      .get()

    expect($('nav').attr('aria-label')).toBe('Made-up areas')
    expect(links).toEqual([
      { href: '/area/first', text: '01The first' },
      { href: '/area/second', text: '02The second' },
      { href: '/inspired-by', text: 'Made-up stories' },
      { href: '/how-we-got-here', text: 'How it was made up' }
    ])
    expect($('nav a span[aria-hidden="true"]').first().text()).toBe('01')
  })

  test.each([
    ['second', '/area/second'],
    ['stories', '/inspired-by'],
    ['investment', '/how-we-got-here']
  ])('marks %s as the current page', (current, href) => {
    const { $ } = render('curated', { current })

    expect($('[aria-current]')).toHaveLength(1)
    expect($('[aria-current="page"]').attr('href')).toBe(href)
  })

  test('marks nothing current on a page outside the areas', () => {
    expect(render('curated').$('[aria-current]')).toHaveLength(0)
  })

  test('has a closed menu button for the site-header script, with both its words', () => {
    const { $ } = render('curated')
    const button = $('button.mobile-menu-toggle')

    expect($('header').attr('data-module')).toBe('site-header')
    expect(button.attr('aria-expanded')).toBe('false')
    expect(button.attr('aria-controls')).toBe('area-navigation')
    expect(button.text().trim()).toBe('Made-up menu')
    expect(button.attr('data-closed-text')).toBe('Made-up menu')
    expect(button.attr('data-open-text')).toBe('Made-up close')
    expect($('header').attr('class')).toBe('site-header curated-header')
  })

  test('hides the header on scroll when the page asks', () => {
    expect(
      render('curated', { hideOnScroll: true }).$('header').attr('class')
    ).toBe('site-header curated-header hides-on-scroll')
  })
})

describe('The static layout', () => {
  test('shows the page’s own header links', () => {
    const { $ } = render('static', { pageClass: 'assess-page' })

    expect($('body > div').attr('class')).toBe('assess-page')
    expect($('header.site-header').attr('class')).toBe('site-header')
    expect($('.wordmark').attr('aria-label')).toBe('Made-up hub home')
    expect($('.wordmark').text()).toBe('Made-up hub')
    expect($('nav').attr('aria-label')).toBe('Made-up navigation')
    expect(
      $('nav a')
        .map((_i, el) => `${$(el).attr('href')} ${$(el).text()}`)
        .get()
    ).toEqual(['/assess Made-up assess', '/challenges Made-up challenges'])
  })
})

describe('The bare and publication layouts', () => {
  test('have no site header', () => {
    expect(render('bare').$('.site-header')).toHaveLength(0)
    expect(render('publication').$('.site-header')).toHaveLength(0)
  })

  test('put the page’s classes on main', () => {
    expect(
      render('bare', { mainClass: 'curated-pack story-page' })
        .$('main')
        .attr('class')
    ).toBe('curated-pack story-page')
  })

  test('add the publication’s own stylesheet after the site’s', () => {
    const { $ } = render('publication', { mainClass: 'pub' })
    const sheets = $('head > link[rel="stylesheet"]')
      .map((_i, el) => $(el).attr('href'))
      .get()

    expect(sheets).toHaveLength(2)
    expect(sheets[1]).toMatch(/publication/)
    expect($('main').attr('class')).toBe('pub')
  })
})
