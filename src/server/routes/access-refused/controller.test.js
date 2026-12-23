import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'

describe('#accessRefusedController', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('shows the access-refused page with 403', async () => {
    const response = await server.inject({ url: '/access-refused' })
    const $ = load(response.result)

    expect(response.statusCode).toBe(statusCodes.forbidden)
    expect($('title').text()).toBe('You do not have access / Innovation Hub')
    // The service's name as people see it, not its ID
    expect($('.app-header__service-name').text()).toBe('Innovation Hub')
    expect($('h1').text().trim()).toBe('You do not have access')
    expect($('[data-testid="access-refused-reason"]').text()).toContain(
      'not in the group of people who can use this service'
    )
  })

  test('is open: it needs no session', () => {
    const route = server.match('GET', '/access-refused')

    expect(route.settings.auth).toBe(false)
  })

  test('works without JavaScript and has no inline code', async () => {
    const { result } = await server.inject({ url: '/access-refused' })
    const $ = load(result)

    expect($('script:not([src])')).toHaveLength(0)
    expect($('[style]')).toHaveLength(0)
    expect($('form')).toHaveLength(0)
  })

  test('carries the strict policy and noindex', async () => {
    const { headers } = await server.inject({ url: '/access-refused' })

    expect(headers['content-security-policy']).toContain("default-src 'self'")
    expect(headers['x-robots-tag']).toBe('noindex, nofollow')
  })
})
