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

describe('the notes poster', () => {
  const story = {
    layout: 'notes',
    portrait: {
      media: 'media/photo.png',
      alt: 'A made-up portrait',
      width: 400,
      height: 300
    },
    blocks: [
      {
        paragraphs: [
          { text: 'A made-up block', strong: true },
          { text: 'and more.' }
        ],
        note: { paragraphs: ['A note.'], list: ['A point', 'Another point'] }
      },
      { paragraphs: [{ text: 'A second block.' }] }
    ],
    quote: 'A made-up quote.',
    quoteNote: { paragraphs: ['A note on the quote.'] }
  }

  test('crops the portrait inside the circle, with the shade over it', () => {
    const $ = render(story)

    const portrait = $('.profile-portrait.notes-portrait')
    expect(
      portrait
        .children()
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual([
      'profile-portrait-circle',
      'notes-portrait-crop',
      'profile-portrait-shade'
    ])
    const photo = portrait.find('.notes-portrait-crop img')
    expect([photo.attr('src'), photo.attr('alt'), photo.attr('width')]).toEqual(
      ['/media/photo-address.png', 'A made-up portrait', '400']
    )
  })

  test('numbers the blocks, marks strong paragraphs and adds their notes', () => {
    const $ = render(story)

    expect(
      $('.notes-block')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual(['notes-block notes-block-1', 'notes-block notes-block-2'])
    expect($('.notes-block-1 p.is-strong').text()).toBe('A made-up block')
    expect($('.notes-block-1 .notes-note li')).toHaveLength(2)
    expect($('.notes-block-2 .notes-note')).toHaveLength(0)
    expect($('.notes-quote .notes-note p').text()).toBe('A note on the quote.')
  })
})

describe('the scene poster', () => {
  const image = (alt) => ({
    media: 'media/photo.png',
    alt,
    width: 400,
    height: 300
  })

  test('hides a decorative landscape, fades it if asked, and adds the portrait and notes', () => {
    const $ = render({
      layout: 'scene',
      landscape: { ...image(''), fade: true },
      portrait: image('A made-up portrait'),
      quote: ['A made-up quote,', 'in two parts.'],
      notes: ['A note.']
    })

    expect($('.scene-landscape').attr('aria-hidden')).toBe('true')
    expect($('.scene-landscape .scene-fade')).toHaveLength(1)
    expect($('.scene-portrait img').attr('alt')).toBe('A made-up portrait')
    expect($('.scene-copy').attr('class')).toBe('scene-copy')
    expect($('.scene-quote p')).toHaveLength(2)
    expect($('.scene-notes p').text()).toBe('A note.')
    expect($('.scene-lead, .scene-list')).toHaveLength(0)
  })

  test('shows a described landscape, with a lead and list on a card', () => {
    const $ = render({
      layout: 'scene',
      landscape: image('A made-up room'),
      quote: ['A made-up quote.'],
      lead: 'A made-up lead:',
      list: ['One', 'Two'],
      card: true
    })

    expect($('.scene-landscape').attr('aria-hidden')).toBeUndefined()
    expect($('.scene-fade, .scene-portrait, .scene-notes')).toHaveLength(0)
    expect($('.scene-copy').attr('class')).toBe('scene-copy is-card')
    expect($('.scene-lead').text()).toBe('A made-up lead:')
    expect($('.scene-list li')).toHaveLength(2)
  })
})

describe('the icons poster', () => {
  test('lays out the themes the poster has places for, each icon at its place’s size', () => {
    const themes = Array.from({ length: 7 }, (_, index) => ({
      title: `Theme ${index + 1}`,
      detail: ['Made up.'],
      icon: 'media/photo.png'
    }))
    const $ = render({ layout: 'icons', title: 'Made-up themes', themes })

    expect($('h2.icons-title').text()).toBe('Made-up themes')
    expect($('.icons-theme')).toHaveLength(6)
    expect($('.icons-icon img').first().attr('src')).toBe(
      '/media/photo-address.png'
    )
    expect($('.icons-icon img').first().attr('width')).toBe('80.2217')
    expect($('.icons-icon img').last().attr('height')).toBe('75.9279')
  })
})

describe('the examples poster', () => {
  const screen = (data) => ({
    media: 'media/photo.png',
    alt: 'A made-up screen',
    ...data
  })
  const story = {
    layout: 'examples',
    voice: {
      media: 'media/photo.png',
      alt: 'A made-up leader',
      role: 'A made-up role'
    },
    quote: 'A made-up pull quote.',
    title: 'Made-up examples',
    examples: {
      integration: screen(),
      naturalCapital: screen({
        heading: 'A made-up heading',
        tags: ['One', 'Two']
      }),
      scenario: screen({
        heading: 'A made-up scenario',
        list: [
          { strong: 'First:', text: ' made up', strongFirst: true },
          { strong: 'second', text: 'Made up, ' },
          { text: 'Nothing strong' }
        ]
      })
    }
  }

  test('draws each example as a fixed composition that scales to fit', () => {
    const $ = render(story)

    expect(
      $('.scale-to-fit')
        .map((_i, el) => $(el).attr('class'))
        .get()
    ).toEqual([
      'scale-to-fit examples-piece examples-voice',
      'scale-to-fit examples-piece examples-card examples-integration',
      'scale-to-fit examples-piece examples-card examples-natural-capital',
      'scale-to-fit examples-piece examples-card examples-scenario'
    ])
    expect($('.scale-to-fit > .scale-to-fit-inner')).toHaveLength(4)
    expect($('[data-module="scale-to-fit"]')).toHaveLength(4)
    expect($('.examples-voice figcaption').text()).toBe('A made-up role')
    expect($('.examples-title').text()).toBe('Made-up examples')
    expect($('.examples-tags li')).toHaveLength(2)
  })

  test('stacks the scenario’s highlights over its sketch, art and patches in order', () => {
    const $ = render(story)

    const layers = $('.examples-scenario .examples-layer')
    expect(layers).toHaveLength(41)
    expect(layers.first().attr('src')).toBe('/media/scenarioV25.svg')
    expect(layers.eq(11).is('span.examples-patch')).toBe(true)
    expect(layers.last().attr('src')).toBe('/media/scenarioV36.svg')
  })

  test('puts each list item’s strong words first or last, as written', () => {
    const $ = render(story)

    expect(
      $('.examples-list li')
        .map((_i, li) => $(li).html())
        .get()
    ).toEqual([
      '<strong>First:</strong> made up',
      'Made up, <strong>second</strong>',
      'Nothing strong'
    ])
  })
})
