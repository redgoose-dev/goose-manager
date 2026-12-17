import { dateStore } from '@/store/app.js'
import { request } from '@/libs/api.js'

export async function getIndex()
{
  const res = await request('/auth/token/', {
    query: {
      order: 'srl DESC',
    },
  })
  if (!(res?.data?.index?.length > 0)) return []
  const date = dateStore()
  return res.data.index.map(o => {
    return {
      srl: o.srl,
      accessToken: o.access,
      description: o.description,
      regdate: date.format(o.created_at, 'full'),
    }
  })
}

export async function createToken(data)
{
  await request('/auth/token/', {
    method: 'put',
    body: { description: data.description.trim() },
  })
}

export async function editToken(srl, data)
{
  await request(`/auth/token/${srl}/`, {
    method: 'patch',
    body: { description: data.description.trim() },
  })
}

export async function deleteToken(srl)
{
  await request(`/auth/token/${srl}/`, {
    method: 'delete',
  })
}
