import { renderComponent } from '#/test-helpers/component-helpers.js'

// Made-up prose
const paragraph = (...content) => ({ type: 'paragraph', content })
const text = (value, marks = {}) => ({ text: value, ...marks })
const prose = (blocks, params = {}) =>
  renderComponent('prose', { blocks, ...params })
const html = ($) => $('body').html().replace(/\n+/g, '')

describe('Prose component', () => {
  test('renders a heading at its level, with strong and emphasised text', () => {
    const $ = prose([
      {
        type: 'heading',
        level: 3,
        content: [
          text('A made-up '),
          text('strong', { strong: true }),
          text(' and '),
          text('emphasised', { emphasis: true }),
          text(' and '),
          text('both', { strong: true, emphasis: true })
        ]
      }
    ])

    expect(html($)).toBe(
      '<h3>A made-up <strong>strong</strong> and <em>emphasised</em> and <strong><em>both</em></strong></h3>'
    )
  })

  test('escapes copy and link addresses: the blocks hold text, never markup', () => {
    const $ = prose([
      paragraph(text('<script>alert("made up")</script>'), {
        link: '/a"b',
        content: [text('<b>a link</b>')]
      })
    ])

    expect($('script')).toHaveLength(0)
    expect($('b')).toHaveLength(0)
    expect($('p').text()).toBe('<script>alert("made up")</script><b>a link</b>')
    expect($('a').attr('href')).toBe('/a"b')
  })

  test('shows code as written, escaped, with no placeholders filled', () => {
    const $ = prose(
      [
        paragraph(
          text('Use '),
          text('<a href="{{year}}">', { code: true }),
          text(' in '),
          text('{{year}}', { code: true, strong: true })
        )
      ],
      { values: { year: 2026 } }
    )

    expect($('a')).toHaveLength(0)
    expect(html($)).toBe(
      '<p>Use <code>&lt;a href="{{year}}"&gt;</code> in <strong><code>{{year}}</code></strong></p>'
    )
  })

  test('renders a link around its text', () => {
    const $ = prose([
      paragraph(text('Read '), {
        link: '/about',
        content: [text('about', { strong: true })]
      })
    ])

    expect(html($)).toBe(
      '<p>Read <a href="/about"><strong>about</strong></a></p>'
    )
  })

  test('puts a one-paragraph list item straight in the li, and longer items as blocks', () => {
    const $ = prose([
      {
        type: 'list',
        ordered: false,
        items: [
          [paragraph(text('One'))],
          [paragraph(text('Two')), paragraph(text('Three'))]
        ]
      }
    ])

    expect(html($)).toBe('<ul><li>One</li><li><p>Two</p><p>Three</p></li></ul>')
  })

  test('renders an ordered list, and a flow list as steps', () => {
    const $ = prose([
      {
        type: 'list',
        ordered: true,
        style: 'flow',
        items: [[paragraph(text('First'))]]
      }
    ])

    expect(html($)).toBe('<ol class="example-flow-list"><li>First</li></ol>')
  })

  test('renders each quoted line as a paragraph, in a span in the example narratives', () => {
    const quote = {
      type: 'quote',
      blocks: [paragraph(text('A made-up line'))]
    }

    expect(html(prose([quote]))).toBe(
      '<blockquote><p>A made-up line</p></blockquote>'
    )
    expect(html(prose([quote], { variant: 'example' }))).toBe(
      '<blockquote><p><span>A made-up line</span></p></blockquote>'
    )
  })

  test('renders a break as a pause hidden from assistive technology', () => {
    expect(html(prose([{ type: 'break' }]))).toBe(
      '<div class="example-break" aria-hidden="true"></div>'
    )
  })

  test('fills the copy placeholders, and fails on one without a value', () => {
    const blocks = [paragraph(text('In {{currentYear}}'))]

    expect(prose(blocks, { values: { currentYear: 2026 } })('p').text()).toBe(
      'In 2026'
    )
    expect(() => prose(blocks)).toThrow('No value for {{currentYear}}')
  })

  describe('a video', () => {
    const params = {
      media: {
        'media/assets/made-up.mp4': '/media/aaa.mp4',
        'media/assets/made-up-poster.jpg': '/media/bbb.jpg'
      },
      video: {
        silentLabel: 'A made-up silent {{experimentTitle}} loop',
        playText: 'Made-up play',
        playLabel: 'Made-up play label',
        pauseText: 'Made-up pause',
        pauseLabel: 'Made-up pause label',
        experimentTitle: 'made-up'
      }
    }

    test('plays the item’s media, with the page’s words, and native controls until the script starts', () => {
      const $ = prose(
        [
          {
            type: 'video',
            media: 'media/assets/made-up.mp4',
            poster: 'media/assets/made-up-poster.jpg'
          }
        ],
        params
      )

      expect($('figure').attr('data-module')).toBe('example-video')
      expect($('video source').attr('src')).toBe('/media/aaa.mp4')
      expect($('video').attr('poster')).toBe('/media/bbb.jpg')
      expect($('video').attr('aria-label')).toBe(
        'A made-up silent made-up loop'
      )
      expect($('video').attr('controls')).toBeDefined()
      expect($('button').text()).toBe('Made-up play')
      expect($('button').attr('aria-label')).toBe('Made-up play label')
      expect($('button').attr('hidden')).toBeUndefined()
      expect($('button').data()).toEqual({
        playText: 'Made-up play',
        playLabel: 'Made-up play label',
        pauseText: 'Made-up pause',
        pauseLabel: 'Made-up pause label'
      })
    })

    test('fails when the item has no such media', () => {
      expect(() =>
        prose([{ type: 'video', media: 'media/assets/missing.mp4' }], params)
      ).toThrow(/null or undefined/)
    })
  })

  test('fails on a diagram the site does not draw', () => {
    expect(() => prose([{ type: 'diagram', name: 'made-up' }])).toThrow(
      'No diagram is called made-up'
    )
  })
})
