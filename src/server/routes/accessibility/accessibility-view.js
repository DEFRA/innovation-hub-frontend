import { fillPlaceholders } from '#/config/nunjucks/filters/fill-placeholders.js'
import { siteContext } from '#/server/common/helpers/site.js'

/** What the page reads, with the shared parts (spec 003 research R2). */
export const accessibilityQuery = {
  path: '/accessibility',
  items: ['accessibilityStatement/accessibility-statement']
}

/**
 * The accessibility statement's context, from content read with `withSite(accessibilityQuery)`.
 * Its wording follows the GOV.UK model statement, filled with the statement's facts.
 */
export function accessibilityView(content) {
  const { text, prose } = content.page.data
  const statement =
    content.items['accessibilityStatement/accessibility-statement'].data
  const values = {
    ...statement,
    pagesTested: statement.testing.pagesTested,
    tools: statement.testing.tools.join(text.toolsJoin),
    notYetTested: statement.notYetTested.join(text.notYetTestedJoin)
  }
  const fully = statement.compliance === 'full'

  return {
    site: siteContext(content),
    meta: {
      title: text.metaTitle,
      description: fillPlaceholders(text.metaDescription, values)
    },
    mainClass: 'statement',
    text,
    prose,
    statement,
    values,
    howAccessible:
      fully && statement.nonCompliances.length === 0
        ? text.howAccessibleNoKnownIssues
        : text.howAccessibleKnownIssues,
    compliance: fully ? text.complianceFull : text.compliancePartial
  }
}
