import { load } from 'cheerio'

import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'

// Made-up copy for the names the posters ask for
const text = {
  systemsFirstStepLabel: '1. Made-up first step',
  systemsToolsLabel: 'Where the made-up data lives',
  profileWishlistHeading: 'Made-up wishlist:',
  stepsLabel: 'How the made-up work goes',
  stepsTagCsv: 'Made-up CSV',
  stepsTagManualWork: 'Made-up manual work'
}

// Every piece of artwork at a made-up address named for it
const art = new Proxy({}, { get: (_target, name) => `/media/${name}.svg` })

function render(story) {
  return load(
    nunjucksEnvironment.renderString(
      '{% from "posters/macro.njk" import appPoster %}{{ appPoster({ story: story, text: text }) }}',
      {
        story: {
          art,
          media: { 'media/photo.png': '/media/photo-address.png' },
          ...story
        },
        text
      }
    )
  )
}

const srcs = ($, selector) =>
  $(selector)
    .map((_i, img) => $(img).attr('src'))
    .get()

describe('the systems poster', () => {
  const story = {
    layout: 'systems',
    person: 'made-up',
    portrait: { media: 'media/photo.png', alt: 'A made-up portrait' },
    quotes: [{ text: 'A made-up quote.' }, { text: 'Another.' }],
    howTheyWork: {
      title: 'How the made-up work happens',
      stats: [{ figure: '4', detail: 'made-up systems' }, { figure: 'Weekly' }]
    },
    tools: [
      {
        id: 'made-up-sheet',
        arrowArt: 'arrowMadeUpSheet',
        name: 'Made-up sheet',
        icon: 'media/photo.png'
      },
      {
        id: 'portal',
        arrowArt: 'arrowPortal',
        name: 'Made-up portal',
        detail: 'Where it arrives',
        icon: 'media/photo.png'
      }
    ],
    cost: {
      title: 'What it costs',
      burden: 'A made-up burden',
      stats: [{ figure: '10%' }]
    }
  }

  test('shows what they told us, with the portrait in its round box', () => {
    const $ = render(story)

    expect($('.story-step-1').attr('aria-label')).toBe('1. Made-up first step')
    expect($('.story-portrait img').attr('src')).toBe(
      '/media/photo-address.png'
    )
    expect($('.story-portrait img').attr('alt')).toBe('A made-up portrait')
    expect($('.story-portrait-glow img').attr('src')).toBe(
      '/media/portraitGlow.svg'
    )
    expect(
      $('blockquote')
        .map((_i, quote) => $(quote).attr('class'))
        .get()
    ).toEqual(['story-quote story-quote-1', 'story-quote story-quote-2'])
  })

  test('names each step, with its stats', () => {
    const $ = render(story)

    expect($('#story-step-2-title').text()).toBe('How the made-up work happens')
    expect(
      $('.story-step-2 .story-stat h4')
        .map((_i, h) => $(h).text())
        .get()
    ).toEqual(['4', 'Weekly'])
    expect($('.story-step-2 .story-stat p')).toHaveLength(1)
    expect($('#story-step-3-title').text()).toBe('What it costs')
    expect($('.story-cost p').text()).toBe('A made-up burden')
  })

  test('lists the systems, each with its own arrow from the fan', () => {
    const $ = render(story)

    expect($('.story-tools').attr('aria-label')).toBe(
      'Where the made-up data lives'
    )
    expect(
      $('.story-tool')
        .map((_i, li) => $(li).attr('class'))
        .get()
    ).toEqual([
      'story-tool story-tool-made-up-sheet',
      'story-tool story-tool-portal'
    ])
    expect(
      $('.story-fan .story-arrow')
        .map((_i, a) => $(a).attr('class'))
        .get()
    ).toEqual([
      'story-arrow story-arrow-made-up-sheet',
      'story-arrow story-arrow-portal'
    ])
    expect(srcs($, '.story-fan img')).toEqual([
      '/media/arrowMadeUpSheet.svg',
      '/media/arrowPortal.svg'
    ])
    // Sized by their own files
    expect($('.story-fan img').attr('width')).toBeUndefined()
    expect($('.story-arrow-step-1 img').attr('width')).toBe('79.8335')
  })
})

describe('the steps poster', () => {
  const steps = [
    { text: 'Open it', icon: 'monitor', tag: 'csv' },
    { text: 'Type it', icon: 'keyboard', tag: 'manual' },
    { text: 'Look for it', icon: 'magnifier' },
    { text: 'Tick it', icon: 'checklist' },
    { text: 'Copy it', icon: 'table', tag: 'manual' },
    { text: 'Chart it', icon: 'chart', tag: 'csv' },
    { text: 'No place for it', icon: 'monitor' }
  ]
  const story = {
    layout: 'steps',
    steps,
    illustration: { media: 'media/photo.png', alt: 'A made-up illustration' },
    quote: 'It is all made up.'
  }

  test('numbers the steps the poster has places for', () => {
    const $ = render(story)

    expect($('ol.flow-steps').attr('aria-label')).toBe(
      'How the made-up work goes'
    )
    expect($('.flow-step')).toHaveLength(6)
    expect(
      $('.flow-number')
        .map((_i, n) => $(n).text())
        .get()
    ).toEqual(['1', '2', '3', '4', '5', '6'])
    expect($('.flow-arrows img')).toHaveLength(5)
  })

  test('tags the first five steps that have tags', () => {
    const $ = render(story)

    expect(
      $('.flow-tag')
        .map((_i, tag) => $(tag).text())
        .get()
    ).toEqual(['Made-up CSV', 'Made-up manual work', 'Made-up manual work'])
    expect($('.flow-tag.is-csv .flow-layered.is-excel img')).toHaveLength(19)
    expect(srcs($, '.flow-tag.is-csv .flow-layered img').at(-1)).toBe(
      '/media/excelGroup.svg'
    )
    expect($('.flow-tag.is-manual .flow-tag-icon').attr('src')).toBe(
      '/media/iconManualWork.svg'
    )
  })

  test('draws each step’s icon from one piece of artwork, or a stack of them', () => {
    const $ = render(story)

    expect(srcs($, 'img.flow-icon-art')).toEqual([
      '/media/iconStep1.svg',
      '/media/iconStep2.svg',
      '/media/iconStep3.svg',
      '/media/iconStep4.svg'
    ])
    expect($('img.flow-icon-art').first().attr('width')).toBe('62.5938')
    expect(srcs($, '.flow-layered.is-table img')).toHaveLength(11)
    expect(srcs($, '.flow-layered.is-table img')[3]).toBe(
      '/media/tableGroup2.svg'
    )
    expect(srcs($, '.flow-layered.is-chart img')).toHaveLength(19)
  })

  test('ends with the quote over the illustration', () => {
    const $ = render(story)

    expect($('.flow-illustration').attr('alt')).toBe('A made-up illustration')
    expect($('.flow-quote p').text()).toBe('It is all made up.”')
  })
})

describe('the profile poster', () => {
  const story = {
    layout: 'profile',
    person: 'made-up-person',
    portrait: {
      media: 'media/photo.png',
      alt: 'A made-up portrait',
      caption: 'A made-up caption'
    },
    context: ['First.', 'Second.'],
    gap: { finding: 'A finding', quote: 'A quote', notes: ['A note.'] },
    quote: 'A made-up quote.',
    wishlist: [{ title: 'A wish', detail: 'Made-up detail.' }]
  }

  test('shows the portrait in its round box, captioned, and what they see', () => {
    const $ = render(story)

    expect($('.profile-portrait-circle').attr('src')).toBe(
      '/media/portraitCircle.svg'
    )
    expect($('.profile-portrait-image').attr('alt')).toBe('A made-up portrait')
    expect($('figcaption').text()).toBe('A made-up caption')
    expect($('.profile-context p')).toHaveLength(2)
    expect($('.profile-gap-notes p').text()).toBe('A note.')
  })

  test('lists the wishlist under its heading', () => {
    const $ = render(story)

    expect($('.profile-wishlist').attr('aria-labelledby')).toBe(
      'made-up-person-wishlist'
    )
    expect($('#made-up-person-wishlist').text()).toBe('Made-up wishlist:')
    expect($('.profile-wishlist h4').text()).toBe('A wish')
    expect(srcs($, '.profile-wishlist .profile-rule')).toEqual([
      '/media/wishlistRule.svg',
      '/media/wishlistRule.svg'
    ])
  })
})
