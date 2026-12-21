import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'

describe('#cookiesController', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  const rows = async () => {
    const $ = load((await server.inject({ url: '/cookies' })).result)
    return $('[data-testid="cookies"] tbody tr')
      .map((_i, row) => [
        $(row)
          .find('td')
          .map((_j, cell) => $(cell).text().trim())
          .get()
      ])
      .get()
  }

  test('shows the cookies page without a session', async () => {
    const response = await server.inject({ url: '/cookies' })
    const $ = load(response.result)

    expect(response.statusCode).toBe(statusCodes.ok)
    expect($('title').text()).toMatch(/^Cookies \|/)
    expect($('h1').text().trim()).toBe('Cookies')
  })

  test('lists only the session, CSRF and sign-in state cookies', async () => {
    const names = (await rows()).map(([name]) => name)

    expect(names).toEqual(['session', 'crumb', 'sign-in-state'])
  })

  test('gives the session cookie its configured lifetime', async () => {
    const [session] = await rows()

    expect(session[2]).toBe('8 hours')
  })

  test('lists every cookie a visit through sign-in sets', async () => {
    const listed = (await rows()).map(([name]) => name)
    const start = await server.inject('/auth/sign-in?redirect=%2F')
    const set = start.headers['set-cookie'].map(
      (cookie) => cookie.split('=')[0]
    )

    expect(set).toContain('sign-in-state')
    expect(listed).toEqual(expect.arrayContaining(set))
  })

  test('is open: it needs no session', () => {
    expect(server.match('GET', '/cookies').settings.auth).toBe(false)
  })

  test('works without JavaScript and has no inline code', async () => {
    const $ = load((await server.inject({ url: '/cookies' })).result)

    expect($('script:not([src])')).toHaveLength(0)
    expect($('style')).toHaveLength(0)
    expect($('[style]')).toHaveLength(0)
  })
})
