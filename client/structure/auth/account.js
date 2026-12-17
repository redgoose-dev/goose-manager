import { authStore } from '@/store/auth.js'
import { request } from '@/libs/api.js'

export async function getAccount()
{
  return (await request('/auth/account/')).data
}

export function profileFields(account)
{
  const { uid, name, email, avatar } = account
  return { id: uid, name: name || '', email: email || '', avatar: avatar || '' }
}

export function changedFields(original, form)
{
  return Object.fromEntries(Object.keys(original)
    .filter(key => form[key] !== original[key])
    .map(key => [key, form[key]]))
}

export function updateAccount(body)
{
  return request('/auth/account/', { method: 'patch', body })
}

export async function getAccounts()
{
  return (await request('/auth/accounts/')).data.index
}

// API는 현재 비밀번호 오류와 세션 만료에 동일한 401을 반환한다.
export async function passwordRequest(url, method, body)
{
  const auth = authStore()
  const { token, account } = auth
  const send = () => request(url, { method, body, autoRenew: false })
  try
  {
    return await send()
  }
  catch (error)
  {
    if (error.status !== 401 || account !== auth.account) throw error
    if (token === auth.token) await getAccount()
    if (account !== auth.account || token === auth.token) throw error
    return send()
  }
}

export function createAccount({ id, name, email, avatar, password, current_password })
{
  return passwordRequest('/auth/account/', 'put', {
    id, password, current_password,
    name: name || undefined,
    email: email || undefined,
    avatar: avatar || undefined,
  })
}

export function deleteAccount(srl, current_password)
{
  return passwordRequest(`/auth/account/${srl}/`, 'delete', { current_password })
}
