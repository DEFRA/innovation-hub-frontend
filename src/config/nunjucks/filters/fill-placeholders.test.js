import { fillPlaceholders } from './fill-placeholders.js'

describe('#fillPlaceholders', () => {
  test('fills each placeholder from the values', () => {
    expect(
      fillPlaceholders('In {{currentYear}}, {{name}} made it up.', {
        currentYear: 2026,
        name: 'someone'
      })
    ).toBe('In 2026, someone made it up.')
  })

  test('leaves copy without placeholders as it is', () => {
    expect(fillPlaceholders('Made up { and } braces')).toBe(
      'Made up { and } braces'
    )
  })

  test('fails on a placeholder with no value', () => {
    expect(() => fillPlaceholders('In {{currentYear}}', {})).toThrow(
      'No value for {{currentYear}}'
    )
  })
})
