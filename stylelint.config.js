export default {
  extends: ['stylelint-config-gds/scss'],
  ignoreFiles: ['**/public/**', '**/package/**', '**/vendor/**'],
  overrides: [
    {
      // Today's stylesheets, moved in with their rules unchanged so the pages match the baseline.
      // These rules would change which rule wins, and so the look: each fix would change a
      // selector's specificity (:not(.a):not(.b) is more specific than :not(.a, .b)) or drop an
      // !important the cascade depends on.
      files: [
        'src/client/stylesheets/site/**/*.scss',
        'src/client/stylesheets/publication.scss',
        'src/client/stylesheets/styleguide.scss'
      ],
      rules: {
        'declaration-no-important': null,
        'selector-max-id': null,
        'selector-no-qualifying-type': null,
        'selector-not-notation': null
      }
    }
  ]
}
