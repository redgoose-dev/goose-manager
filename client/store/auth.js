import ServiceError from '../libs/ServiceError.js'
import { defineStore } from 'pinia'
import { localRequest } from '../libs/api.js'
import { dateStore, preferenceStore } from './app.js'

// 쿠키를 공유하는 탭 사이에서도 세션 전환을 순서대로 처리한다.
function sessionRequest(options)
{
  const request = () => localRequest({ method: 'post', timeout: 45000, ...options })
  return globalThis.navigator?.locks
    ? navigator.locks.request('goose-manager-session', request)
    : request()
}

let renewal

export const authStore = defineStore('auth', {
  state: () => ({
    token: '',
    url: '',
    apiUrl: '',
    account: undefined,
  }),
  actions: {
    setup(data)
    {
      if (data.token) this.token = data.token
      if (data.url) this.url = data.url
      if (data.apiUrl) this.apiUrl = data.apiUrl
      if (data.account) this.account = data.account
      if (data.preference)
      {
        const preference = preferenceStore()
        preference.setup(data.preference)
        // setup date store
        const date = dateStore()
        date.locale = preference._locale
        date.timezone = preference._timezone
      }
    },
    destroy()
    {
      this.token = ''
      this.url = ''
      this.apiUrl = ''
      this.account = undefined
      const preference = preferenceStore()
      preference.destroy()
    },
    async checkin()
    {
      try
      {
        // check store
        if (this.token && this.apiUrl && this.account) return true
        // request server for get cookie
        const res = await sessionRequest({
          url: '/zone/checkin/',
        })
        // switching
        if (res?.token && res.apiUrl && res.account)
        {
          this.setup(res)
          return true
        }
        return false
      }
      catch (e)
      {
        return false
      }
    },
    endSession()
    {
      this.destroy()
      location.replace('/auth/login/')
    },
    async checkout()
    {
      const logout = () => sessionRequest({
        url: '/zone/checkout/',
        headers: { Authorization: this.token },
      })
      try
      {
        await logout()
      }
      catch (error)
      {
        // 만료되었거나 다른 탭에서 교체된 쿠키는 계정 확인 후 한 번만 재시도한다.
        if (error.status !== 409) throw error
        await this.renew()
        await logout()
      }
      this.endSession()
    },
    async login(id, password, save)
    {
      const res = await sessionRequest({
        url: '/zone/login/',
        body: {
          id,
          password,
          save,
        },
      })
      this.setup(res)
    },
    async loginWithPasskey({ challenge, credential }, save)
    {
      const res = await sessionRequest({
        url: '/zone/passkey/login/verify/',
        body: { challenge, credential, save },
      })
      this.setup(res)
    },
    async renew()
    {
      if (renewal) return renewal
      const previous = this.token
      renewal = sessionRequest({ url: '/zone/renew/' })
        .then(res => {
          if (!res.token || !res.account || res.account.srl !== this.account?.srl)
          {
            throw new ServiceError('Session changed.', { status: 401 })
          }
          if (this.token !== previous) throw new Error('Session changed.')
          this.token = res.token
        })
        .catch(error => {
          if (error.status === 401 && this.token === previous)
          {
            this.endSession()
          }
          throw error
        })
        .finally(() => { renewal = undefined })
      return renewal
    },
  },
})
