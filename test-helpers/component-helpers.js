import { load } from 'cheerio'
import { camelCase } from 'lodash'

// The service's own environment, so components render in tests as they do on a page: escaped,
// and failing on missing values
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'

export function renderComponent(componentName, params, callBlock) {
  const macroPath = `${componentName}/macro.njk`
  const macroName = `app${
    componentName.charAt(0).toUpperCase() + camelCase(componentName.slice(1))
  }`
  const macroParams = JSON.stringify(params, null, 2)
  let macroString = `{%- from "${macroPath}" import ${macroName} -%}`

  if (callBlock) {
    macroString += `{%- call ${macroName}(${macroParams}) -%}${callBlock}{%- endcall -%}`
  } else {
    macroString += `{{- ${macroName}(${macroParams}) -}}`
  }

  return load(nunjucksEnvironment.renderString(macroString, {}))
}
