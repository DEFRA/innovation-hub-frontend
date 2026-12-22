import { defineConfig } from 'vite'
import { NodePackageImporter } from 'sass-embedded'

import { isOpenAsset } from './src/server/common/helpers/open-assets.js'

// Only the stylesheet and fonts are served open, under /public. Any other file the stylesheet
// refers to, such as an icon, needs sign-in, so its URL points at the protected /assets path
// (PROTECTED_ASSET_PATH) where the server serves it
const protectedAssetPath = '/assets'

export default defineConfig({
  base: '/public',
  build: {
    outDir: '.public',
    manifest: true,
    // Keep every asset a file: the content security policy allows no data: URLs
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: {
        application: 'src/client/javascripts/application.js',
        applicationCss: 'src/client/stylesheets/application.scss',
        // The publication and the style guide each load their own sheet after the site's: they
        // set @page and html rules no other page should have
        publicationCss: 'src/client/stylesheets/publication.scss',
        styleguideCss: 'src/client/stylesheets/styleguide.scss',
        // Linked inside <noscript>: lays out what scripts would otherwise reveal
        noscriptCss: 'src/client/stylesheets/noscript.scss'
      }
    },
    sourcemap: true
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        importers: [new NodePackageImporter()],
        loadPaths: [
          'node_modules',
          'src/client/stylesheets',
          'src/server',
          'src/server/common/components',
          'src/server/common/templates/partials'
        ],
        quietDeps: true,
        sourceMapIncludeSources: true,
        style: 'expanded'
      }
    },
    lightningcss: { errorRecovery: true }
  },
  experimental: {
    renderBuiltUrl(filename) {
      if (!isOpenAsset(filename)) {
        return `${protectedAssetPath}/${filename.replace(/^assets\//, '')}`
      }
    }
  },
  // Dev server
  server: {}
})
