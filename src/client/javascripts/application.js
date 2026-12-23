// Scripts only add to pages, which work without them.
import { startModules } from './start-modules.js'
import { backLink } from './components/back-link.js'
import { backToTop } from './components/back-to-top.js'
import { chapterRail } from './components/chapter-rail.js'
import { carousel } from './components/carousel.js'
import { conceptVideo } from './components/concept-video.js'
import { dismissTooltips } from './components/dismiss-tooltips.js'
import { exampleVideo } from './components/example-video.js'
import { filters } from './components/filters.js'
import { flipCard } from './components/flip-card.js'
import { pipelineTable } from './components/pipeline-table.js'
import { publicationToolbar } from './components/publication-toolbar.js'
import { scaleToFit } from './components/scale-to-fit.js'
import { scrollMemory } from './components/scroll-memory.js'
import { siteHeader } from './components/site-header.js'
import { storyBack } from './components/story-back.js'
import { storyFrame } from './components/story-frame.js'
import { storyPartScroll } from './components/story-part-scroll.js'
import { tabs } from './components/tabs.js'
import { workshop } from './components/workshop.js'

// Each module by the name pages give it in data-module
const modules = {
  'back-link': backLink,
  'back-to-top': backToTop,
  carousel,
  'chapter-rail': chapterRail,
  'concept-video': conceptVideo,
  'dismiss-tooltips': dismissTooltips,
  'example-video': exampleVideo,
  filters,
  'flip-card': flipCard,
  'pipeline-table': pipelineTable,
  'publication-toolbar': publicationToolbar,
  'scale-to-fit': scaleToFit,
  'scroll-memory': scrollMemory,
  'site-header': siteHeader,
  'story-back': storyBack,
  'story-frame': storyFrame,
  'story-part-scroll': storyPartScroll,
  tabs,
  workshop
}

startModules(document, modules)
