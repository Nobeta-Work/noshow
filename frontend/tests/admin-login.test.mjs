// Run with Node 22.18+ using node --test tests/admin-login.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { adminDestination, resolveAdminLogin, saveDestination, takeDestination } from '../src/router/adminLogin.ts'

const anon = async () => null
const skip = async () => assert.fail('unexpected request')
const entry = '/oauth2/authorization/para'
const sso = async () => ({ ssoEnabled: true, loginUrl: entry })

test('an anonymous administrator immediately starts SSO only when configured', async () => {
  assert.deepEqual(await resolveAdminLogin({}, anon, sso), { type: 'sso', url: entry })
  const local = async () => ({ ssoEnabled: false, loginUrl: entry })
  assert.equal((await resolveAdminLogin({}, anon, local)).type, 'local')
  const invalid = async () => ({ ssoEnabled: true, loginUrl: 'https://other.invalid/' })
  assert.equal((await resolveAdminLogin({}, anon, invalid)).type, 'error')
})

test('callback recovery needs a working session and never starts another automatic authorization', async () => {
  const query = { sso: 'complete' }
  assert.equal((await resolveAdminLogin(query, async () => ({ id: 1 }), skip)).type, 'resume')
  assert.equal((await resolveAdminLogin(query, anon, skip)).type, 'error')
  for (const error of ['sso_failed', 'access_denied', 'session_unavailable']) {
    assert.equal((await resolveAdminLogin({ error }, skip, skip)).type, 'error')
  }
})

test('restore only recognized protected routes, once per tab', () => {
  const adminPath = '/admin/images?tag=sunset#image'
  const router = { resolve: path => ({ meta: { requiresAuth: path === adminPath }, fullPath: path }) }
  const store = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    setItem: (key, value) => store.set(key, value),
    getItem: key => store.get(key) ?? null,
    removeItem: key => store.delete(key),
  } })
  try {
    saveDestination(adminPath)
    assert.equal(adminDestination(router, takeDestination()), adminPath)
    assert.equal(takeDestination(), null)
    for (const path of [null, [adminPath], '/admin/login', '/admin/', '/admin/../', '//other.invalid', 'https://other.invalid']) {
      assert.equal(adminDestination(router, path), '/admin/guides')
    }
  } finally {
    delete globalThis.sessionStorage
  }

  assert.doesNotThrow(() => saveDestination(adminPath))
  assert.equal(takeDestination(), null)
})
