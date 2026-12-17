import { $fetch } from 'ofetch'
import { authStore } from '../store/auth.js'
import { filterObjectToQuery } from './object.js'
import ServiceError from './ServiceError.js'

/**
 * 비밀번호 확인 등 세션 만료 외의 401을 반환하는 요청은 autoRenew: false로 호출한다.
 */
export async function request(url, options = {}, retried = false)
{
  const auth = authStore()
  const { token, apiUrl, account } = auth
  if (!apiUrl || !token) throw new ServiceError('Missing session.', { status: 401 })
  const { method, query, body, headers, autoRenew = true } = options
  try
  {
    return await $fetch(url, {
      baseURL: apiUrl,
      method,
      headers: { Authorization: token, ...headers },
      query: query ? filterObjectToQuery(query) : undefined,
      body,
      retry: 0,
      timeout: 15000,
    })
  }
  catch (e)
  {
    if (autoRenew && !retried && e.status === 401 && auth.token && account === auth.account)
    {
      // 이미 갱신된 뒤 도착한 401은 새 토큰으로 한 번만 재시도한다.
      if (auth.token === token) await auth.renew()
      if (auth.account?.srl === account?.srl) return request(url, options, true)
    }
    throw new ServiceError(e.data || e.message, { status: e.status, error: e })
  }
}

/**
 * upload file
 * https://grok.com/chat/0625ae77-9f29-4c8c-80d0-df92fed3b13e
 * @param {object} options
 * @return {Promise<any>}
 */
export function upload(options = {}, retried = false)
{
  const { method, url, data, onProgress, onComplete, onError } = options
  const auth = authStore()
  const { token, account } = auth
  const xhr = new XMLHttpRequest()
  const _formData = formData(data)
  xhr.upload.addEventListener('progress', (e) => {
    if (e.lengthComputable) onProgress(e.total, e.loaded)
  })
  xhr.addEventListener('load', async () => {
    try
    {
      if (xhr.status === 401 && !retried && auth.token && account === auth.account)
      {
        if (auth.token === token) await auth.renew()
        if (account === auth.account) return upload(options, true)
      }
      if (xhr.status >= 400) throw new ServiceError(xhr.responseText, { status: xhr.status })
      onComplete(JSON.parse(xhr.responseText))
    }
    catch (error)
    {
      onError(error)
    }
  })
  xhr.addEventListener('error', (e) => {
    onError(e)
  })
  xhr.open(method, `${auth.apiUrl}${url}`)
  xhr.setRequestHeader('Authorization', token)
  xhr.send(_formData)
}

/**
 * convert object to FormData
 * @param {object} src
 * @return {FormData}
 */
export function formData(src)
{
  if (!src) return null
  let data = new FormData()
  Object.keys(src).forEach(o => {
    if (!o || src[o] === undefined || src[o] === null) return
    data.append(o, src[o])
  })
  return data
}

/**
 * 프로젝트 내부 API 요청
 * @param {object} options
 * @param {string} [options.url]
 * @return {Promise<any>}
 */
export async function localRequest({ url, ...rest })
{
  return await $fetch(url, {
    responseType: 'json',
    ...rest,
  })
}

/**
 * check forms
 * 모든 폼에 에러가 있는지 검사한다.
 * @param {object} src
 * @throws {Error}
 */
export function checkForms(src)
{
  Object.keys(src).forEach(key => {
    if (!!src[key].error) throw new Error(src[key].error)
  })
}
