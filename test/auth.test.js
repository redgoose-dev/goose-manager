import { afterAll, beforeEach, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPinia, setActivePinia } from 'pinia'

const originalFetch = globalThis.fetch
const dir = mkdtempSync(join(tmpdir(), 'manager-auth-'))
await Bun.write(join(dir, 'preference.json'), '{"general":{},"login":{}}')
const env = { DATA_PATH: dir, API_URL: 'https://api.test', COOKIE_PREFIX: 'test', COOKIE_REFRESH_EXPIRES: '14' }
const previous = {}
for (const [key, value] of Object.entries(env))
{
  previous[key] = Bun.env[key]
  Bun.env[key] = value
}
const { default: options } = await import('../server/endpoints/zone/passkey-options.js')
const { default: login, verifyPasskey } = await import('../server/endpoints/zone/login.js')
const { default: checkin } = await import('../server/endpoints/zone/checkin.js')
const { default: checkout } = await import('../server/endpoints/zone/checkout.js')
const { default: renew } = await import('../server/endpoints/zone/renew.js')
const { default: ready } = await import('../server/endpoints/zone/ready.js')
const { authStore } = await import('../client/store/auth.js')
const { request } = await import('../client/libs/api.js')

afterAll(() => {
  globalThis.fetch = originalFetch
  rmSync(dir, { recursive: true })
  for (const [key, value] of Object.entries(previous))
  {
    if (value === undefined) delete Bun.env[key]
    else Bun.env[key] = value
  }
})

const account = { srl: 1, uid: 'goose' }
const tokens = { access: 'new', refresh: 'rotated', expires: 3600 }
const calls = []
function incoming(cookies = '', body = {}, authorization = '')
{
  const req = new Request('https://manager.test/', {
    method: 'POST', body: JSON.stringify(body), headers: { authorization },
  })
  req.cookies = new Bun.CookieMap(cookies)
  return req
}

beforeEach(() => {
  calls.length = 0
  setActivePinia(createPinia())
  globalThis.fetch = async (url, options) => {
    const path = new URL(url, 'https://manager.test').pathname
    const authorization = new Headers(options.headers).get('authorization')
    calls.push({ path, authorization, body: options.body })
    switch (path)
    {
      case '/auth/ready-login/': return Response.json({ data: [{ type: 'password' }] })
      case '/auth/passkey/login/options/': return Response.json({ data: { challenge: 'once', rpId: 'localhost' } })
      case '/auth/passkey/login/verify/':
        if (JSON.parse(options.body).challenge === 'once') return Response.json({ data: tokens })
        break
      case '/auth/login/': return Response.json({ data: tokens })
      case '/auth/checkin/':
        if (authorization === 'offline') return new Response(null, { status: 503 })
        if (authorization === 'new') return Response.json({ data: { account } })
        break
      case '/auth/renew/':
        if (JSON.parse(options.body).refresh === 'old') return Response.json({ data: tokens })
        break
      case '/auth/logout/': return new Response('Complete logout')
      case '/zone/renew/': return Response.json({ token: 'new', account })
      case '/content/':
        if (authorization === 'new') return Response.json({ ok: true })
        break
    }
    return new Response('Unauthorized', { status: 401 })
  }
})

test('ready sends no callback and exposes login methods', async () => {
  const res = await ready(incoming())
  expect((await res.json()).data.methods).toEqual([{ type: 'password' }])
  expect(calls[0].body).toBeUndefined()
})

for (const save of [true, false])
{
  test('login and rotation preserve remember=' + save, async () => {
    const req = incoming('', { id: 'goose', password: 'example', save })
    const res = await login(req)
    const data = await res.json()
    expect(data.account).toEqual(account)
    expect(data.refresh).toBeUndefined()
    expect(JSON.parse(calls[0].body)).toEqual({ id: 'goose', password: 'example' })
    expect(req.cookies.get('test__remember')).toBe(save ? '1' : '0')
    const next = incoming('test__access=expired; test__refresh=old; test__remember=' + Number(save))
    expect((await checkin(next)).status).toBe(200)
    for (const item of [req, next])
    {
      expect(item.cookies.get('test__refresh')).toBe('rotated')
      expect(item.cookies.get('test__access')).toBe('new')
      for (const header of item.cookies.toSetCookieHeaders()) expect(header.includes('Max-Age=')).toBe(save)
    }
  })
}

test('concurrent session recovery rotates once and reuses updated cookies', async () => {
  const results = await Promise.all([renew, checkin].map(fn => fn(incoming('test__refresh=old'))))
  expect(results.map(res => res.status)).toEqual([200, 200])
  expect((await renew(incoming('test__access=new; test__refresh=rotated'))).status).toBe(200)
  expect(calls.filter(o => o.path === '/auth/renew/')).toHaveLength(1)
})

test('invalid refresh clears cookies, upstream outage preserves them', async () => {
  const invalid = incoming('test__refresh=invalid')
  expect((await renew(invalid)).status).toBe(401)
  expect(invalid.cookies.get('test__refresh')).toBeFalsy()
  const offline = incoming('test__access=offline; test__refresh=old')
  expect((await checkin(offline)).status).toBe(503)
  expect(offline.cookies.get('test__refresh')).toBe('old')
})

test('logout revokes the session even after access expiry', async () => {
  const req = incoming('test__access=expired; test__refresh=old', {}, 'expired')
  expect((await checkout(req)).status).toBe(204)
  expect(calls.at(-1).authorization).toBe('new')
  expect(calls.at(-1).path).toBe('/auth/logout/')
  expect(req.cookies.get('test__refresh')).toBeFalsy()
})

test('parallel client requests retry once and explicit password errors skip renewal', async () => {
  authStore().setup({ token: 'expired', account, apiUrl: env.API_URL })
  await expect(request('/content/', { autoRenew: false })).rejects.toMatchObject({ status: 401 })
  expect(calls).toHaveLength(1)
  const results = await Promise.all([request('/content/'), request('/content/')])
  expect(results).toEqual([{ ok: true }, { ok: true }])
  expect(calls.filter(o => o.path === '/zone/renew/')).toHaveLength(1)
})

test('stale tab must synchronize before logging out the current session', async () => {
  const req = incoming('test__access=new; test__refresh=rotated', {}, 'expired')
  expect((await checkout(req)).status).toBe(409)
  expect(req.cookies.get('test__refresh')).toBe('rotated')
  expect(calls).toHaveLength(0)
})

test('repeated 401 stops after a single retry', async () => {
  authStore().setup({ token: 'expired', account, apiUrl: env.API_URL })
  await expect(request('/unauthorized/')).rejects.toMatchObject({ status: 401 })
  expect(calls.map(o => o.path)).toEqual(['/unauthorized/', '/zone/renew/', '/unauthorized/'])
})

test('a different account cannot replay an outstanding request', async () => {
  const auth = authStore()
  auth.setup({ token: 'expired', account: { srl: 2 }, apiUrl: env.API_URL })
  const previousLocation = globalThis.location
  let redirect
  globalThis.location = { replace: url => { redirect = url } }
  try
  {
    await expect(request('/content/')).rejects.toMatchObject({ status: 401 })
    expect(calls.map(o => o.path)).toEqual(['/content/', '/zone/renew/'])
    expect(auth.token).toBe('')
    expect(redirect).toBe('/auth/login/')
  }
  finally
  {
    if (previousLocation) globalThis.location = previousLocation
    else delete globalThis.location
  }
})

test('passkey login relays options and saves the same session as password login', async () => {
  const prepared = await options(incoming())
  expect(prepared.headers.get('cache-control')).toBe('no-store')
  const { data } = await prepared.json()
  expect(data.rpId).toBe('localhost')
  const credential = { id: 'test', response: { userHandle: 'handle' } }
  const req = incoming('', { challenge: data.challenge, credential, save: false })
  const response = await verifyPasskey(req)
  const result = await response.json()
  expect(JSON.parse(calls[1].body)).toEqual({ challenge: 'once', credential })
  expect(result.account).toEqual(account)
  expect(result.refresh).toBeUndefined()
  expect(req.cookies.get('test__refresh')).toBe('rotated')
  expect(req.cookies.get('test__remember')).toBe('0')
})

test('missing or rejected assertions never issue cookies', async () => {
  expect((await verifyPasskey(incoming())).status).toBe(400)
  const req = incoming('', { challenge: 'expired', credential: { id: 'test' } })
  expect((await verifyPasskey(req)).status).toBe(401)
  expect(req.cookies.toSetCookieHeaders()).toHaveLength(0)
  expect(calls).toHaveLength(1)
})

test('guest checkin is empty without touching the API or setting cookies', async () => {
  const req = incoming()
  expect((await checkin(req)).status).toBe(204)
  expect(calls).toHaveLength(0)
  expect(req.cookies.toSetCookieHeaders()).toHaveLength(0)
})
