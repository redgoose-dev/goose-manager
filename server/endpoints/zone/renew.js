import { restoreSession, clearSession, sessionResponse } from '../../libs/auth.js'
import { onRequest, onResponse, printMessage, isDev } from '../../libs/server.js'

export default async function renew(req, ctx)
{
  onRequest(req, ctx)
  let response
  try
  {
    // 다른 탭에서 이미 교체한 유효한 쿠키는 그대로 사용한다.
    const session = await restoreSession(req)
    response = sessionResponse(session)
  }
  catch (e)
  {
    if (isDev()) printMessage('error', e.message)
    if (e.status === 401) clearSession(req)
    response = new Response('Failed renew.', { status: e.status || 502 })
  }
  finally
  {
    onResponse(req, response, ctx)
  }
  return response
}
