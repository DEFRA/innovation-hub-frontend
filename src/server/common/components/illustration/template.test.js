import { renderComponent } from '#/test-helpers/component-helpers.js'

describe('Illustration component', () => {
  test('shows a decorative illustration as an image with no text', () => {
    const $ = renderComponent('illustration', { src: '/media/made-up.svg' })
    const img = $('img')

    expect(img.attr('class')).toBe('line-illustration')
    expect(img.attr('src')).toBe('/media/made-up.svg')
    expect(img.attr('alt')).toBe('')
    expect([img.attr('width'), img.attr('height')]).toEqual(['200', '140'])
  })

  test('describes an illustration the page names', () => {
    const $ = renderComponent('illustration', {
      src: '/media/made-up.svg',
      alt: 'A made-up drawing'
    })

    expect($('img').attr('alt')).toBe('A made-up drawing')
  })
})
