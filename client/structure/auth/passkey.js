import { browserSupportsWebAuthn, startAuthentication, startRegistration, WebAuthnAbortService } from '@simplewebauthn/browser'
import { localRequest, request } from '@/libs/api.js'
import { authStore } from '@/store/auth.js'
import { passwordRequest } from './account.js'

class RegistrationError extends Error {}

export function supportsPasskey()
{
  return !!globalThis.isSecureContext && browserSupportsWebAuthn() &&
    !!navigator.credentials?.create && !!navigator.credentials?.get
}

export function cancelPasskey()
{
  WebAuthnAbortService.cancelCeremony()
}

export async function authenticatePasskey(signal)
{
  const { data } = await localRequest({ url: '/zone/passkey/login/options/', method: 'post', timeout: 15000, signal })
  signal?.throwIfAborted()
  const credential = await startAuthentication({ optionsJSON: data })
  signal?.throwIfAborted()
  return { challenge: data.challenge, credential }
}

export async function getPasskeys()
{
  return (await request('/auth/passkey/')).data.index
}

export async function registerPasskey(name, password, signal)
{
  const auth = authStore()
  const { data } = await passwordRequest('/auth/passkey/register/options/', 'post', { password })
  signal?.throwIfAborted()
  const token = auth.token
  const credential = await startRegistration({ optionsJSON: data })
  signal?.throwIfAborted()
  if (token !== auth.token) throw new RegistrationError('Session changed.')
  // 등록 challenge는 발급 당시 세션에 연결되므로 갱신 후 재전송할 수 없다.
  try
  {
    await request('/auth/passkey/register/verify/', {
      method: 'post',
      autoRenew: false,
      body: { name: name.trim(), challenge: data.challenge, credential },
    })
  }
  catch (error)
  {
    if (error.status === 401) throw new RegistrationError('Registration verification failed.', { cause: error })
    throw error
  }
}

export function renamePasskey(srl, name)
{
  return request(`/auth/passkey/${srl}/`, { method: 'patch', body: { name: name.trim() } })
}

export function deletePasskey(srl, password)
{
  return passwordRequest(`/auth/passkey/${srl}/`, 'delete', { password })
}

export function passkeyError(error, login = false)
{
  switch (error.name)
  {
    case 'AbortError':
    case 'NotAllowedError': return '인증이 취소되었거나 시간이 초과되었습니다.'
    case 'InvalidStateError': return '이 기기에 이미 등록된 패스키가 있습니다.'
    case 'SecurityError': return '현재 도메인에서 패스키를 사용할 수 없습니다. 서버의 RP ID 설정을 확인하세요.'
    case 'NotSupportedError':
    case 'ConstraintError': return '이 기기에서 필요한 인증 방식을 지원하지 않습니다.'
  }
  switch (error.status)
  {
    case 401: return login ? '패스키를 확인할 수 없습니다. 다시 로그인해 주세요.' : '현재 비밀번호를 확인하세요.'
    case 404: return '패스키를 찾을 수 없거나 서버에서 패스키를 사용할 수 없습니다.'
    case 409: return '이미 등록된 패스키인지 확인하고 다시 시도하세요.'
    case 422: return '패스키 요청 형식이 올바르지 않습니다.'
    case 429: return '요청이 많습니다. 잠시 후 다시 시도하세요.'
  }
  if (error instanceof RegistrationError)
    return '세션이 변경되었거나 등록 검증에 실패했습니다. 등록을 다시 시작하세요.'
  return login ? '패스키로 로그인하지 못했습니다.' : '패스키 요청을 처리하지 못했습니다. 다시 시도하세요.'
}
