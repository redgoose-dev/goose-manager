import { afterEach, beforeEach, expect, test } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'
import { authStore } from '../client/store/auth.js'
import { changedFields, profileFields, getAccount, updateAccount, createAccount, deleteAccount, getAccounts } from '../client/structure/auth/account.js'
import { getIndex, createToken, editToken, deleteToken } from '../client/structure/auth/token.js'

const originalFetch = globalThis.fetch
const account = { srl: 1, uid: 'goose', avatar: 'https://example.com/image' }
const calls = []
const responses = []

beforeEach(() => {
  setActivePinia(createPinia())
  authStore().setup({ account, token: 'old', apiUrl: 'https://api.test' })
  globalThis.fetch = async (url, options) => {
    calls.push({
      path: new URL(url, 'https://manager.test').pathname,
      method: options.method || 'GET',
      body: options.body ? JSON.parse(options.body) : undefined,
      token: new Headers(options.headers).get('authorization'),
    })
    return responses.shift() || new Response('Complete')
  }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  calls.length = responses.length = 0
})

test('profile maps uid to id and preserves intentional blank avatar', async () => {
  responses.push(Response.json({ data: account }))
  const fields = profileFields(await getAccount())
  expect(changedFields(fields, fields)).toEqual({})
  await updateAccount(changedFields(fields, { ...fields, id: 'new-id', avatar: '' }))
  expect(calls[1]).toMatchObject({ path: '/auth/account/', method: 'PATCH', body: { id: 'new-id', avatar: '' } })
  expect(Object.keys(calls[1].body)).toHaveLength(2)
  await updateAccount({ password: 'changed' })
  expect(calls[2].body).toEqual({ password: 'changed' })
})

test('list, create and delete use the requesting account password and omit empty fields', async () => {
  responses.push(Response.json({ data: { index: [account] } }))
  expect(await getAccounts()).toEqual([account])
  const credentials = { id: 'editor', current_password: 'mine', password: 'theirs' }
  await createAccount({ ...credentials, email: '', confirmation: 'theirs' })
  await deleteAccount(2, 'mine')
  expect(calls[0].path).toBe('/auth/accounts/')
  expect(calls[1].body).toEqual(credentials)
  expect(calls[1].method).toBe('PUT')
  expect(calls[2]).toMatchObject({ method: 'DELETE', path: '/auth/account/2/', body: { current_password: 'mine' } })
})

test('wrong current password does not rotate or repeat deletion', async () => {
  responses.push(new Response('Unauthorized', { status: 401 }), Response.json({ data: account }))
  await expect(deleteAccount(2, 'wrong')).rejects.toMatchObject({ status: 401 })
  expect(calls.map(call => call.method)).toEqual(['DELETE', 'GET'])
})

test('expired session retries only after replacement', async () => {
  responses.push(new Response(null, { status: 401 }), new Response(null, { status: 401 }),
    Response.json({ token: 'new', account }), Response.json({ data: account }))
  await deleteAccount(2, 'mine')
  expect(calls.map(call => call.path)).toEqual([
    '/auth/account/2/', '/auth/account/', '/zone/renew/', '/auth/account/', '/auth/account/2/',
  ])
  expect(calls.at(-1).token).toBe('new')
})

test('last account and duplicate ID conflicts propagate without retry', async () => {
  responses.push(new Response(null, { status: 409 }), new Response(null, { status: 409 }))
  await expect(deleteAccount(1, 'mine')).rejects.toMatchObject({ status: 409 })
  await expect(createAccount({ id: 'goose', current_password: 'mine', password: 'other' })).rejects.toMatchObject({ status: 409 })
  expect(calls).toHaveLength(2)
})

test('public tokens support empty list, full access values, JSON changes and revocation', async () => {
  const access = '1234567890abcdef1234567890abcdef'
  responses.push(new Response(null, { status: 204 }), Response.json({ data: { index: [
    { srl: 3, access, description: 'site', created_at: '2026-12-17T02:00:00Z' },
  ] } }))
  expect(await getIndex()).toEqual([])
  const [item] = await getIndex()
  expect(item.accessToken).toBe(access)
  await createToken({ description: ' blog ' })
  await editToken(3, { description: 'website', access })
  await deleteToken(3)
  expect(calls[2]).toMatchObject({ method: 'PUT', body: { description: 'blog' } })
  expect(calls[3].body).toEqual({ description: 'website' })
  expect(calls[4]).toMatchObject({ path: '/auth/token/3/', method: 'DELETE', body: undefined })
})
