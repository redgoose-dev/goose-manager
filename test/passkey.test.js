import { afterEach, beforeEach, expect, test } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'
import { authStore } from '../client/store/auth.js'
import {
  authenticatePasskey, registerPasskey, getPasskeys, renamePasskey, deletePasskey, supportsPasskey, passkeyError,
} from '../client/structure/auth/passkey.js'

const originalFetch = globalThis.fetch
const calls = []
const options = { challenge: 'AQID', user: { id: 'AQ' } }
const bytes = new Uint8Array([1]).buffer
const credential = {
  id: 'AQ', rawId: bytes, type: 'public-key', getClientExtensionResults: () => ({}),
  response: { clientDataJSON: bytes, attestationObject: bytes, signature: bytes, userHandle: bytes, authenticatorData: bytes },
}
const account = { srl: 1, uid: 'goose' }
let rejectVerify

beforeEach(() => {
  setActivePinia(createPinia())
  authStore().setup({ token: 'active', account, apiUrl: 'https://api.test' })
  calls.length = 0
  rejectVerify = false
  globalThis.PublicKeyCredential = class {}
  globalThis.isSecureContext = true
  navigator.credentials = { create: async () => credential, get: async () => credential }
  globalThis.fetch = async (url, init) => {
    const path = new URL(url, 'https://manager.test').pathname
    calls.push({ path, method: init.method, body: init.body && JSON.parse(init.body) })
    if (path.endsWith('/options/')) return Response.json({ data: options })
    if (path.endsWith('/verify/') && rejectVerify) return new Response('Unauthorized', { status: 401 })
    if (path.startsWith('/zone/')) return Response.json({ account, token: 'signed-in' })
    return Response.json({ data: { index: [{ srl: 7, name: 'Laptop' }] } })
  }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  delete globalThis.PublicKeyCredential
  delete globalThis.isSecureContext
  delete navigator.credentials
})

test('registration sends password only for options and forwards the challenge once', async () => {
  await registerPasskey(' Laptop ', 'current')
  expect(calls[0].body).toEqual({ password: 'current' })
  expect(calls[1].body).toMatchObject({ name: 'Laptop', challenge: 'AQID', credential: { response: { attestationObject: 'AQ' } } })
  expect(calls[1].body.password).toBeUndefined()
  expect((await getPasskeys())[0].name).toBe('Laptop')
  await renamePasskey(7, 'Office')
  await deletePasskey(7, 'current')
  expect(calls[3]).toMatchObject({ path: '/auth/passkey/7/', method: 'PATCH', body: { name: 'Office' } })
  expect(calls[4]).toMatchObject({ path: '/auth/passkey/7/', method: 'DELETE', body: { password: 'current' } })
})

test('login preserves userHandle and remember preference without a password', async () => {
  const auth = authStore()
  auth.destroy()
  await auth.loginWithPasskey(await authenticatePasskey(), true)
  expect(calls[1].body).toMatchObject({ challenge: 'AQID', credential: { response: { userHandle: 'AQ' } }, save: true })
  expect(calls[1].body.password).toBeUndefined()
  expect(auth.token).toBe('signed-in')
})

test('unsupported context or user cancellation allows password fallback', async () => {
  expect(supportsPasskey()).toBe(true)
  globalThis.isSecureContext = false
  expect(supportsPasskey()).toBe(false)
  navigator.credentials.get = async () => { throw new DOMException('Cancelled', 'NotAllowedError') }
  await expect(authenticatePasskey()).rejects.toMatchObject({ name: 'NotAllowedError' })
  expect(calls).toHaveLength(1)
})

test('session rotation while the device is prompting aborts registration', async () => {
  navigator.credentials.create = async () => {
    authStore().token = 'replaced'
    return credential
  }
  await expect(registerPasskey('Laptop', 'current')).rejects.toThrow('Session changed')
  expect(calls).toHaveLength(1)
})

test('failed verification never replays a single-use challenge', async () => {
  rejectVerify = true
  const error = await registerPasskey('Laptop', 'current').catch(e => e)
  expect(passkeyError(error)).toContain('등록을 다시 시작')
  expect(calls).toHaveLength(2)
})
