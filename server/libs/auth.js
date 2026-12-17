import ServiceError from '../extends/ServerError.js'
import * as api from './api.js'
import * as cookie from './cookie.js'
import { defaultCookieExpires } from './assets.js'

const { API_URL, API_CLIENT_URL, URL_PATH } = Bun.env
const pending = new Map()

export function clearSession(req)
{
  for (const key of ['access', 'refresh', 'remember']) cookie.remove(req, key)
}

export async function issue(req, path, body)
{
  const { content } = await api.request(path, { request: req, method: 'post', body })
  const tokens = content?.data
  if (!tokens?.access || !tokens.refresh || !(Number(tokens.expires) > 0))
  {
    throw new ServiceError('Invalid session response.', { status: 502 })
  }
  return tokens
}

export function saveSession(req, tokens, remember)
{
  const lifetime = remember ? defaultCookieExpires : undefined
  cookie.save(req, 'access', tokens.access, remember ? Number(tokens.expires) : undefined)
  cookie.save(req, 'refresh', tokens.refresh, lifetime)
  cookie.save(req, 'remember', remember ? '1' : '0', lifetime)
}

export async function renewSession(req)
{
  const refresh = cookie.get(req, 'refresh')
  if (!refresh) throw new ServiceError('Missing refresh token.', { status: 401 })

  // 동시에 들어온 요청은 한 번만 사용할 수 있는 refresh를 공유한다.
  if (!pending.has(refresh))
  {
    pending.set(refresh, issue(req, '/auth/renew/', { refresh })
      .finally(() => pending.delete(refresh)))
  }
  const tokens = await pending.get(refresh)
  // 이전 버전에서는 로그인 유지를 선택한 경우에만 refresh가 존재했다.
  saveSession(req, tokens, cookie.get(req, 'remember') !== '0')
  return tokens.access
}

export async function checkAccount(req, access)
{
  const { content } = await api.request('/auth/checkin/', {
    request: req,
    method: 'post',
    headers: { Authorization: access },
  })
  const account = content?.data?.account
  if (!account?.srl) throw new ServiceError('Missing account.', { status: 502 })
  return account
}

export async function restoreSession(req)
{
  const access = cookie.get(req, 'access')
  if (access)
  {
    try
    {
      return { token: access, account: await checkAccount(req, access) }
    }
    catch (error)
    {
      if (error.status !== 401) throw error
    }
  }
  const token = await renewSession(req)
  return { token, account: await checkAccount(req, token) }
}

export function sessionResponse(session, preference)
{
  return Response.json({
    ...session,
    url: URL_PATH,
    apiUrl: API_CLIENT_URL || API_URL,
    preference,
  }, { headers: { 'Cache-Control': 'no-store' } })
}
