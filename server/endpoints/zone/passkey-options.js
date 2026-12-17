import { request } from '../../libs/api.js'
import { onRequest, onResponse } from '../../libs/server.js'

export default async function passkeyOptions(req, ctx)
{
  onRequest(req, ctx)
  let response
  try
  {
    const { content } = await request('/auth/passkey/login/options/', { method: 'post', request: req })
    if (!content?.data?.challenge) throw new Error('Missing challenge.')
    response = Response.json({ data: content.data }, { headers: { 'Cache-Control': 'no-store' } })
  }
  catch (error)
  {
    response = new Response('Failed to prepare passkey login.', { status: error.status || 502 })
  }
  onResponse(req, response, ctx)
  return response
}
