import { roles, sessionStrategy } from '#/server/plugins/auth.js'

/**
 * `server.inject` auth for a made-up signed-in person, skipping the sign-in itself.
 *
 *   server.inject({ url: '/', auth: signedIn() })
 */
export function signedIn(personRoles = [roles.reader]) {
  return {
    strategy: sessionStrategy,
    credentials: {
      oid: '00000000-0000-4000-8000-000000000001',
      name: 'Test Reader',
      email: 'reader@example.com',
      roles: personRoles
    },
    artifacts: { accessToken: 'made-up-access-token' }
  }
}
