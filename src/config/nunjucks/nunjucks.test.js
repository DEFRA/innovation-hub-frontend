import { nunjucksEnvironment } from './nunjucks.js'

describe('#nunjucksEnvironment', () => {
  test('fails on output of a value the page was not given, so missing copy never shows as a blank', () => {
    expect(() =>
      nunjucksEnvironment.renderString('<h1>{{ heading }}</h1>', {})
    ).toThrow(/attempted to output null or undefined value/)
  })

  test('lets a template test for a value it may not have', () => {
    expect(
      nunjucksEnvironment.renderString(
        '{% if caption %}{{ caption }}{% endif %}',
        {}
      )
    ).toBe('')
  })

  test('escapes copy', () => {
    expect(
      nunjucksEnvironment.renderString('{{ text }}', { text: '<b>Made up</b>' })
    ).toBe('&lt;b&gt;Made up&lt;/b&gt;')
  })
})
