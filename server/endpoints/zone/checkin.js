import * as cookie from '../../libs/cookie.js'
import { restoreSession, clearSession, sessionResponse } from '../../libs/auth.js'
import { onRequest, onResponse, printMessage, isDev } from '../../libs/server.js'
import { getPreferenceData } from './get-preference.js'

export default async function checkin(req, ctx)
{
  onRequest(req, ctx)
  let response
  try
  {
    if (!cookie.get(req, 'access') && !cookie.get(req, 'refresh'))
    {
      response = new Response(null, { status: 204 })
      return response
    }
    const session = await restoreSession(req)
    response = sessionResponse(session, await getPreferenceData())
  }
  catch (e)
  {
    if (isDev()) printMessage('error', e.message)
    if (e.status === 401) clearSession(req)
    response = new Response('Failed checkin.', { status: e.status || 502 })
  }
  finally
  {
    onResponse(req, response, ctx)
  }
  return response
}
