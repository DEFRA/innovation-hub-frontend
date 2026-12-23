import { load } from 'cheerio'

import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { madeUpDiagramPages } from '#/test-helpers/content-view.js'

const page = madeUpDiagramPages['diagram-delivery-passport']

const draw = (data = page) =>
  load(
    nunjucksEnvironment.renderString(
      '{% from "delivery-passport/macro.njk" import appDeliveryPassport %}{{ appDeliveryPassport(page) }}',
      { page: data }
    )
  )

const texts = ($, selector, within) =>
  (within ? within.find(selector) : $(selector))
    .map((_i, el) => $(el).text().replace(/\s+/g, ' ').trim())
    .get()

describe('the delivery passport', () => {
  test('is a carousel of seven slides, each named with its place, the first showing', () => {
    const $ = draw()
    const section = $('section.dp-carousel')

    expect(section.attr('data-module')).toBe('carousel')
    expect(section.attr('aria-roledescription')).toBe('made-up carousel')
    expect(section.attr('aria-label')).toBe('Made-up carouselAriaLabel')
    const slides = $('.dp-slide')
    expect(slides).toHaveLength(7)
    expect(slides.first().attr('aria-label')).toBe(
      'Made-up 1 of 7: Made-up slideTitles 1'
    )
    expect(slides.first().attr('aria-roledescription')).toBe('made-up slide')
    expect(slides.first().attr('role')).toBe('group')
    expect(
      slides.map((_i, el) => $(el).attr('hidden') ?? 'shown').get()
    ).toEqual(['shown', ...Array(6).fill('hidden')])
    expect(texts($, '.dp-slide-number')).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07'
    ])
    expect(texts($, '.dp-slide-text', slides.eq(6))).toEqual([
      '07 Made-up slideTitles 7 Made-up slideLeads 7 Made-up slideNotes 7'
    ])
  })

  test('starts at the first slide: previous disabled, its dot current, its status', () => {
    const $ = draw()
    const [previous, next] = $('.dp-carousel-arrow').toArray()

    expect($(previous).attr('disabled')).toBeDefined()
    expect($(previous).attr('aria-label')).toBe('Made-up previousLabel')
    expect($(next).attr('disabled')).toBeUndefined()
    const dots = $('.dp-carousel-dots button')
    expect(dots).toHaveLength(7)
    expect(dots.eq(1).attr('aria-label')).toBe(
      'Made-up screen 2: Made-up slideTitles 2'
    )
    expect(dots.map((_i, el) => $(el).attr('aria-current')).get()).toEqual([
      'true'
    ])
    const status = $('.dp-carousel-status')
    expect(status.attr('aria-live')).toBe('polite')
    expect(status.text()).toBe('Made-up screen 1 of 7')
    expect(status.attr('data-status')).toBe(
      'Made-up screen {{slideNumber}} of {{slideCount}}'
    )
  })

  test('draws each screen with nothing to focus, and the current navigation item', () => {
    const $ = draw()

    expect($('.dp-screen')).toHaveLength(7)
    expect($('.dp-screen a, .dp-screen button, .dp-screen input')).toHaveLength(
      0
    )
    expect(texts($, '.dp-logotype span', $('.dp-screen').first())).toEqual([
      'Made-up screenLogotypeLines 1',
      'Made-up screenLogotypeLines 2',
      'Made-up screenLogotypeLines 3'
    ])
    expect(
      $('.dp-screen')
        .map((_i, el) => $(el).find('.dp-nav .is-current').text())
        .get()
    ).toEqual([
      'Made-up screenNavItems 3',
      'Made-up screenNavItems 3',
      'Made-up screenNavItems 2',
      'Made-up screenNavItems 1',
      'Made-up screenNavItems 1',
      'Made-up screenNavItems 1',
      'Made-up screenNavItems 1'
    ])
  })

  test('draws the route with the first two stages done, and the stamps in their colours', () => {
    const $ = draw()
    const steps = $('.dp-steps li')

    expect(steps).toHaveLength(8)
    expect(steps.map((_i, el) => $(el).attr('class') ?? '').get()).toEqual([
      'is-done',
      'is-done',
      '',
      '',
      '',
      '',
      '',
      ''
    ])
    expect(texts($, '.dp-steps .dp-tag')).toEqual([
      'Made-up routeDoneTag',
      'Made-up routeDoneTag'
    ])
    const stamps = $('.dp-stamps:not(.is-compact) li')
    expect(stamps).toHaveLength(6)
    expect(
      stamps.map((_i, el) => $(el).find('.dp-tag').attr('class')).get()
    ).toEqual([
      'dp-tag is-green',
      'dp-tag is-green',
      'dp-tag is-yellow',
      'dp-tag is-blue',
      'dp-tag is-grey',
      'dp-tag is-grey'
    ])
    expect(texts($, 'small', stamps.eq(4))).toEqual([
      'Made-up passportPlatformNote'
    ])
    expect($('.dp-stamps.is-compact .dp-tag.is-green')).toHaveLength(8)
  })

  test('marks which checks found their evidence', () => {
    const $ = draw()

    expect(
      $('.dp-checks strong')
        .map((_i, el) => [[$(el).attr('class'), $(el).text()]])
        .get()
    ).toEqual([
      ['is-missing', 'Made-up bookCheckResults 1'],
      ['is-missing', 'Made-up bookCheckResults 2'],
      ['is-found', 'Made-up bookCheckResults 3'],
      ['is-found', 'Made-up bookCheckResults 4'],
      ['is-found', 'Made-up bookCheckResults 5']
    ])
  })

  test('fails when the content has a different number of slides from the screens it draws', () => {
    const fewer = structuredClone(page)
    fewer.text.slideTitles.pop()

    expect(() => draw(fewer)).toThrow(
      'The delivery passport draws 7 screens, not 6'
    )
  })
})
