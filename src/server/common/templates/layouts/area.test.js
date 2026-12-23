import { load } from 'cheerio'

import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { areaView } from '#/server/routes/area/area-view.js'
import { madeUpAreaView } from '#/test-helpers/content-view.js'

function render(key) {
  const html = nunjucksEnvironment.renderString(
    '{% extends "layouts/area.njk" %}{% block composition %}<p class="made-up-composition">Made up</p>{% endblock %}',
    {
      ...areaView(madeUpAreaView(key)),
      getAssetPath: (asset) => `/public/${asset}`
    }
  )
  return load(html)
}

const text = ($, selector) => $(selector).text().replace(/\s+/g, ' ').trim()

describe('the area layout', () => {
  test('marks the area in the header and colours the page', () => {
    const $ = render('made-up-sequence')

    expect($('title').text()).toBe('Made-up sequence / Made-up hub')
    expect($('.curated-pack').attr('class')).toBe(
      'curated-pack curated-area colour-wash-coral'
    )
    expect($('a[aria-current="page"]').attr('href')).toBe(
      '/area/made-up-sequence'
    )
  })

  test('shows the hero, with the first paragraph of the standfirst', () => {
    const $ = render('made-up-sequence')

    expect($('.area-hero-crumbs a.curated-back-link').attr('href')).toBe('/')
    expect(text($, '.area-hero-crumbs')).toBe('← Made-up back')
    expect(text($, '.area-hero-title .eyebrow')).toBe('A made-up eyebrow')
    expect(text($, '.area-hero-title h1')).toBe('Made-up sequence')
    expect(text($, '.area-hero-copy p')).toBe('A made-up standfirst.')
    expect($('.area-export').attr('href')).toBe(
      '/publication?area=made-up-sequence'
    )
    expect(text($, '.area-export')).toBe('Export this made-up area ↗')
    expect($('.area-export b').attr('aria-hidden')).toBe('true')
  })

  test('labels the composition with the area’s name', () => {
    const $ = render('made-up-sequence')

    expect($('section.area-composition').attr('aria-label')).toBe(
      'Made-up sequence contents'
    )
    expect($('section.area-composition .made-up-composition')).toHaveLength(1)
  })

  test('the first area leads back to all the areas, and on to the next', () => {
    const $ = render('made-up-sequence')
    const links = $('.area-footer a')

    expect(links.map((_i, el) => $(el).attr('href')).get()).toEqual([
      '/',
      '/area/made-up-themes'
    ])
    expect(links.map((_i, el) => text($, el)).get()).toEqual([
      'All made-up areas ← The made-up areas',
      'Next made-up area Made-up themes →'
    ])
  })

  test('the last area leads back to the one before, and to the start', () => {
    const $ = render('made-up-themes')
    const links = $('.area-footer a')

    expect(links.map((_i, el) => $(el).attr('href')).get()).toEqual([
      '/area/made-up-sequence',
      '/'
    ])
    expect(links.map((_i, el) => text($, el)).get()).toEqual([
      'Previous made-up area ← Made-up sequence',
      'Back to the made-up start The made-up areas ↗'
    ])
  })
})
