import inert from '@hapi/inert'

import { home } from '../routes/home/index.js'
import { area } from '../routes/area/index.js'
import { experiment } from '../routes/experiment/index.js'
import { preview } from '../routes/preview/index.js'
import { assess } from '../routes/assess/index.js'
import { assessMissions } from '../routes/assess-missions/index.js'
import { assessTeams } from '../routes/assess-teams/index.js'
import { assessPersonas } from '../routes/assess-personas/index.js'
import { assessThemes } from '../routes/assess-themes/index.js'
import { workshop } from '../routes/workshop/index.js'
import { howWeGotHere } from '../routes/how-we-got-here/index.js'
import { inspiredBy } from '../routes/inspired-by/index.js'
import { about } from '../routes/about/index.js'
import { accessibility } from '../routes/accessibility/index.js'
import { styleguide } from '../routes/styleguide/index.js'
import { publication } from '../routes/publication/index.js'
import { challenges } from '../routes/challenges/index.js'
import { pipelineCheck } from '../routes/pipeline-check/index.js'
import { accessRefused } from '../routes/access-refused/index.js'
import { auth } from '../routes/auth/index.js'
import { robots } from '../routes/robots/index.js'
import { privacy } from '../routes/privacy/index.js'
import { cookies } from '../routes/cookies/index.js'
import { media } from '../routes/media/index.js'
import { addresses } from '../routes/addresses/index.js'
import { health } from '../routes/health/index.js'
import { serveStaticFiles } from './serve-static-files.js'
import { config } from '#/config/config.js'

export const router = {
  plugin: {
    name: 'router',
    async register(server) {
      await server.register([inert])
      // Health-check route. Used by platform to check if service is running, do not remove!
      await server.register([health])
      // Application specific routes, add your own routes here
      await server.register([
        auth,
        home,
        area,
        experiment,
        preview,
        assess,
        assessMissions,
        assessTeams,
        assessPersonas,
        assessThemes,
        workshop,
        inspiredBy,
        howWeGotHere,
        pipelineCheck,
        about,
        challenges,
        accessibility,
        styleguide,
        publication,
        accessRefused,
        robots,
        privacy,
        cookies,
        media,
        addresses
      ])

      // Static assets
      if (!config.get('isProduction') && !config.get('isTest')) {
        await server.register(
          (await import('./vite-dev-assets.js')).viteDevAssets
        )
      } else {
        await server.register(serveStaticFiles)
      }
    }
  }
}
