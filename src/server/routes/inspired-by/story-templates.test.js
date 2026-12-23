import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import { madeUpItem, madeUpView } from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// Made-up copy for the names the template asks for
const text = {
  metaTitle: '{{personName}}: a made-up story',
  metaTitleWithParts:
    '{{personName}}: a made-up story, part {{part}} of {{partCount}}',
  metaDescriptionFallback: 'A made-up snapshot of {{personName}}.',
  backLinkText: '← Made-up back',
  eyebrow: 'A made-up snapshot',
  posterLabel: '{{personName}}: made-up poster',
  posterLabelWithParts:
    '{{personName}}: made-up poster, part {{part}} of {{partCount}}',
  pagerLabel: 'Made-up parts, showing {{part}} of {{partCount}}',
  pagerPartLabel: 'Made-up part {{partNumber}} of {{partCount}}',
  stepsLabel: 'How the made-up work goes'
}

const story = (key, path, data) => ({
  ...madeUpItem(
    'personStory',
    key,
    { layout: 'steps', ...data },
    { 'media/drawing.svg': '/media/drawing-address.svg' }
  ),
  path
})

// A poster body with nothing in it, for the tests of the page around it
const emptyScene = {
  landscape: { media: 'media/drawing.svg', alt: '', width: 4, height: 3 },
  quote: []
}

const kinds = {
  inspirationPerson: [
    madeUpItem('inspirationPerson', 'grower', {
      name: 'Made-up grower',
      role: 'Made up',
      portrait: 'media/grower.png'
    })
  ],
  personStory: [
    story('grower-part-3', '/inspired-by/grower/3', {
      person: 'grower',
      part: 3,
      layout: 'scene',
      ...emptyScene
    }),
    story('grower', '/inspired-by/grower', {
      person: 'grower',
      layout: 'scene',
      ...emptyScene,
      team: 'Made-up growers',
      need: 'I need a made-up field.'
    }),
    story('grower-part-2', '/inspired-by/grower/2', {
      person: 'grower',
      part: 2,
      layout: 'icons',
      title: 'Made-up themes',
      themes: []
    }),
    {
      ...story('checker', '/inspired-by/checker', {
        person: 'checker',
        steps: [],
        illustration: { media: 'media/drawing.svg', alt: '' },
        quote: 'A made-up quote.',
        artwork: { stepArrow: 'media/arrow.svg' }
      }),
      media: {
        'media/drawing.svg': '/media/drawing-address.svg',
        'media/arrow.svg': '/media/arrow-address.svg'
      }
    }
  ]
}

// Another kind of item at an address under the stories
const notAStory = {
  ...madeUpItem('page', 'made-up-page', { text: {} }),
  path: '/inspired-by/made-up-page'
}

describe('a story page', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
    backend.get.mockImplementation((url) => {
      const path = new URL(url, 'http://backend').searchParams.get('path')
      const page = [...kinds.personStory, notAStory].find(
        (item) => item.path === path
      )
      return Promise.resolve(
        page
          ? {
              statusCode: 200,
              payload: madeUpView({
                page,
                items: {
                  'page/story-page': madeUpItem('page', 'story-page', { text })
                },
                kinds
              })
            }
          : { statusCode: 404, payload: {} }
      )
    })
  })

  async function open(url) {
    const response = await server.inject({ url, auth: signedIn() })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  test('reads the part by its address, with the copy, the stories and the people', async () => {
    await open('/inspired-by/grower/2')

    const query = new URL(backend.get.mock.calls.at(-1)[0], 'http://backend')
      .searchParams
    expect(query.get('path')).toBe('/inspired-by/grower/2')
    expect(query.getAll('item')).toContain('page/story-page')
    expect(query.getAll('kind')).toEqual(
      expect.arrayContaining(['personStory', 'inspirationPerson'])
    )
  })

  test.each([
    ['part 1 at its part address', '/inspired-by/grower/1'],
    ['a part beyond the last', '/inspired-by/grower/4'],
    ['a person with no story', '/inspired-by/nobody'],
    ['another kind of item', '/inspired-by/made-up-page']
  ])('%s is not found', async (_, url) => {
    const response = await server.inject({ url, auth: signedIn() })

    expect(response.statusCode).toBe(404)
  })

  test('has no site navigation, and a way back to the stories that returns the reader to their place', async () => {
    const $ = await open('/inspired-by/grower')

    expect($('header.site-header')).toHaveLength(0)
    expect($('main').attr('class')).toBe('curated-pack story-page')
    const back = $('.story-intro a.story-back')
    expect(back.attr('href')).toBe('/inspired-by')
    expect(back.attr('data-module')).toBe('story-back')
    expect(back.text()).toBe('← Made-up back')
    expect($('.story-intro .eyebrow').text()).toBe('A made-up snapshot')
    expect($('h1.visually-hidden').text()).toBe('Made-up grower')
  })

  test('titles a story in parts with its part, and describes it by its need', async () => {
    const $ = await open('/inspired-by/grower')

    expect($('title').text()).toContain(
      'Made-up grower: a made-up story, part 1 of 3'
    )
    expect($('meta[name="description"]').attr('content')).toBe(
      'I need a made-up field.'
    )
  })

  test('titles a story in one part without parts, and describes it from the copy without a need', async () => {
    const $ = await open('/inspired-by/checker')

    // A person not among the people is named by their key
    expect($('title').text()).toContain('checker: a made-up story')
    expect($('title').text()).not.toContain('part')
    expect($('meta[name="description"]').attr('content')).toBe(
      'A made-up snapshot of checker.'
    )
    expect($('main').attr('data-module')).toBeUndefined()
    expect($('.story-pager')).toHaveLength(0)
    expect($('article').attr('aria-label')).toBe('checker: made-up poster')
  })

  test('frames the poster for its layout and part, labelled, with the team and the need', async () => {
    const $ = await open('/inspired-by/grower/2')

    expect($('.story-frame').attr('data-module')).toBe('story-frame')
    const poster = $('.story-frame > article.story-poster')
    expect(poster.attr('class')).toBe('story-poster is-icons story-grower-2')
    expect(poster.attr('aria-label')).toBe(
      'Made-up grower: made-up poster, part 2 of 3'
    )

    const first = await open('/inspired-by/grower')
    expect(first('article').attr('class')).toBe(
      'story-poster is-scene story-grower'
    )
    expect(first('.story-header h2.story-banner').text()).toBe(
      'Made-up growers'
    )
    expect(first('.story-header .story-need').text()).toBe(
      'I need a made-up field.'
    )
  })

  test('pages between the parts in order, marking the one shown, and keeps the reader’s place', async () => {
    const $ = await open('/inspired-by/grower/2')

    expect($('main').attr('data-module')).toBe('story-part-scroll')
    const pager = $('.story-header nav.story-pager')
    expect(pager.attr('aria-label')).toBe('Made-up parts, showing 2 of 3')
    expect(
      pager
        .find('.story-pager-item a')
        .map((_i, a) => [
          [
            $(a).text(),
            $(a).attr('href'),
            $(a).attr('aria-label'),
            $(a).attr('aria-current')
          ]
        ])
        .get()
    ).toEqual([
      ['1', '/inspired-by/grower', 'Made-up part 1 of 3', undefined],
      ['2', '/inspired-by/grower/2', 'Made-up part 2 of 3', 'page'],
      ['3', '/inspired-by/grower/3', 'Made-up part 3 of 3', undefined]
    ])
  })
})
