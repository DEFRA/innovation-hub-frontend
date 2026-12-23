import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build } from 'vite'

import { allTokenClasses } from '#/server/common/helpers/style-tokens.js'

describe('#application stylesheet build', () => {
  let outDir
  let css
  let assets
  let pageSheets

  beforeAll(async () => {
    outDir = await mkdtemp(path.join(tmpdir(), 'stylesheet-build-'))
    await build({
      configFile: 'vite.config.js',
      logLevel: 'silent',
      build: { outDir, emptyOutDir: true }
    })
    assets = await readdir(path.join(outDir, 'assets'))
    const read = (entry) =>
      readFile(
        path.join(
          outDir,
          'assets',
          assets.find(
            (file) => file.startsWith(`${entry}-`) && file.endsWith('.css')
          )
        ),
        'utf8'
      )
    css = await read('applicationCss')
    pageSheets = {
      publication: await read('publicationCss'),
      styleguide: await read('styleguideCss'),
      noscript: await read('noscriptCss')
    }
  })

  afterAll(async () => {
    await rm(outDir, { recursive: true, force: true })
  })

  test.each([
    'Bricolage Grotesque Variable',
    'Inter Variable',
    'Open Sans Variable',
    'IBM Plex Mono'
  ])('declares the %s font', (family) => {
    expect(css).toMatch(new RegExp(`@font-face\\{font-family:"?${family}"?;`))
  })

  test('serves every font and icon from the service itself: fonts open, icons behind sign-in', () => {
    const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map(([, url]) => url)

    expect(urls.some((url) => url.endsWith('.svg'))).toBe(true)
    for (const url of urls) {
      expect(url).toMatch(
        /^(\/public\/assets\/[\w-]+\.woff2?|\/assets\/[\w-]+\.svg)$/
      )
      expect(assets).toContain(path.basename(url))
    }
  })

  test('loads nothing from elsewhere and inlines nothing', () => {
    expect(css).not.toMatch(/https?:|data:|govuk/)
  })

  test('holds no copy: labels come from the page through data-label', () => {
    const quoted = [...css.matchAll(/content:\s*("[^"]*"|'[^']*')/g)].map(
      ([, value]) => value
    )

    expect(quoted.length).toBeGreaterThan(0)
    for (const value of quoted) {
      expect(value).not.toMatch(/\p{L}/u)
    }
    expect(css).toContain('content:attr(data-label)')
  })

  test("holds today's site rules, after the service's own", () => {
    expect(css).toMatch(/\.site-header\.curated-header\{/)
    expect(css.indexOf('.app-header{')).toBeLessThan(
      css.indexOf('.site-header.curated-header{')
    )
  })

  describe.each(['publication', 'styleguide', 'noscript'])(
    "the %s page's own sheet",
    (page) => {
      test('is built, and loads nothing from elsewhere and inlines nothing', () => {
        expect(pageSheets[page].length).toBeGreaterThan(0)
        expect(pageSheets[page]).not.toMatch(/https?:|data:|govuk/)
      })

      test('holds no copy', () => {
        const quoted = [
          ...pageSheets[page].matchAll(/content:\s*("[^"]*"|'[^']*')/g)
        ].map(([, value]) => value)

        for (const value of quoted) {
          expect(value).not.toMatch(/\p{L}/u)
        }
      })
    }
  )

  test("keeps the publication's page rules out of the site's sheet", () => {
    expect(pageSheets.publication).toContain('@page')
    expect(css).not.toContain('@page')
  })

  test('the noscript sheet shows the small-screen navigation open and hides its menu button', () => {
    expect(pageSheets.noscript).toMatch(
      /@media \(width<=620px\)\{\.mobile-menu-toggle\{display:none\}\.site-header\.curated-header nav\{[^}]*display:flex/
    )
  })

  test('hides tab panels the tabs do not show, after the rules that would show them', () => {
    const rule =
      /\[role=tabpanel\]\[hidden\],\[data-tab-panel\]\[hidden\][^{]*\{display:none\}/

    expect(css).toMatch(rule)
    expect(css.search(rule)).toBeGreaterThan(css.indexOf('.domain-value{'))
  })

  test('the noscript sheet shows every tab panel under its name, without the tabs', () => {
    expect(pageSheets.noscript).toContain('[role=tablist]{display:none}')
    expect(pageSheets.noscript).toMatch(
      /\.example-scene\[hidden\],\.example-system-diagram\[hidden\]\{display:block\}/
    )
    expect(pageSheets.noscript).toMatch(
      /\.example-narrative\[hidden\],\.domain-value\[hidden\]\{display:grid\}/
    )
    expect(pageSheets.noscript).toMatch(/\.tab-panel-label\{[^}]*display:block/)
  })

  test('the noscript sheet hides the silent loops’ buttons, whose videos have their own controls', () => {
    expect(pageSheets.noscript).toContain('.example-video-toggle{display:none}')
  })

  test('has a rule for every class the style tokens can name', () => {
    const missing = allTokenClasses().filter(
      (name) => !new RegExp(`\\.${name}\\{`).test(css)
    )

    expect(missing).toEqual([])
  })
})
