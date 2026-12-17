import * as api from '../../libs/api.js'
import * as cookie from '../../libs/cookie.js'
import { clearSession, restoreSession } from '../../libs/auth.js'
import { onRequest, onResponse, printMessage, isDev } from '../../libs/server.js'

export default async function checkout(req, ctx)
{
  onRequest(req, ctx)
  const authorization = api.getAuthorization(req)
  const access = cookie.get(req, 'access')
  if (!authorization || access !== authorization)
  {
    const response = new Response('Session changed.', { status: authorization ? 409 : 401 })
    onResponse(req, response, ctx)
    return response
  }

  let response
  try
  {
    const { token } = await restoreSession(req)
    await api.request('/auth/logout/', {
      request: req,
      method: 'post',
      responseType: 'text',
      headers: { Authorization: token },
    })
    response = new Response(null, { status: 204 })
  }
  catch (e)
  {
    if (isDev()) printMessage('error', e.message)
    response = e.status === 401
      ? new Response(null, { status: 204 })
      : new Response('Failed logout.', { status: e.status || 502 })
  }
  finally
  {
    clearSession(req)
    onResponse(req, response, ctx)
  }
  return response
}
