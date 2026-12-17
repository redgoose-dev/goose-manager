import { checkAccount, issue, saveSession, sessionResponse } from '../../libs/auth.js'
import { onRequest, onResponse, printMessage, isDev, getRequestJSON } from '../../libs/server.js'
import { getPreferenceData } from './get-preference.js'

function loginHandler(path, credentials)
{
  return async function login(req, ctx)
  {
    onRequest(req, ctx)
    let response
    try
    {
      const data = (await getRequestJSON(req)) || {}
      const body = credentials(data)
      if (!body) return new Response('Missing credentials.', { status: 400 })
      const tokens = await issue(req, path, body)
      const account = await checkAccount(req, tokens.access)
      const preference = await getPreferenceData()
      saveSession(req, tokens, data.save === true)
      response = sessionResponse({ token: tokens.access, account }, preference)
    }
    catch (e)
    {
      if (isDev()) printMessage('error', e.message)
      response = new Response('Failed login.', { status: e.status || 502 })
    }
    finally
    {
      onResponse(req, response, ctx)
    }
    return response
  }
}

export default loginHandler('/auth/login/', ({ id, password }) =>
  id && password && { id, password })

export const verifyPasskey = loginHandler('/auth/passkey/login/verify/', ({ challenge, credential }) =>
  challenge && credential && { challenge, credential })
