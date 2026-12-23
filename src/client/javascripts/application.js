// Scripts only add to pages, which work without them.
import { startModules } from './start-modules.js'

// Each module by the name pages give it in data-module
const modules = {}

startModules(document, modules)
