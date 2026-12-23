// Scripts only add to pages, which work without them.
import { startModules } from './start-modules.js'
import { siteHeader } from './components/site-header.js'

// Each module by the name pages give it in data-module
const modules = {
  'site-header': siteHeader
}

startModules(document, modules)
