<template>
<AccountDialog
  :open="visible"
  title="계정 수정"
  submit-label="변경사항 저장"
  :disabled="!dirty"
  :busy="busy"
  :message="message"
  @close="close"
  @submit="submit">
  <template #description>
    <p>로그인 아이디와 프로필 정보를 수정합니다.</p>
  </template>
  <Loading v-if="loading"/>
  <AccountFields
    v-else-if="original"
    :form="form"
    :email-required="!!original.email"/>
</AccountDialog>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import { getAccount, updateAccount, profileFields, changedFields } from '@/structure/auth/account.js'
import { Loading } from '@/components/content/index.js'
import AccountDialog from './account-dialog.vue'
import AccountFields from './account-fields.vue'

const emit = defineEmits(['updated'])
const auth = inject('auth')
const toast = inject('toast')
const visible = ref(false)
const loading = ref(false)
const busy = ref(false)
const message = ref('')
const original = ref(null)
const form = ref({})
const changes = computed(() => original.value ? changedFields(original.value, form.value) : {})
const dirty = computed(() => Object.keys(changes.value).length > 0)

defineExpose({ open })

async function open()
{
  visible.value = true
  message.value = ''
  loading.value = true
  original.value = null
  form.value = {}

  // 모달을 다시 연 경우 이전 요청의 응답을 무시한다.
  const pending = form.value
  try
  {
    const account = await getAccount()
    if (form.value !== pending) return
    if (account.srl !== auth.account?.srl) throw new Error('Session changed.')
    original.value = profileFields(account)
    Object.assign(form.value, original.value)
  }
  catch
  {
    if (form.value === pending) message.value = '내 계정을 불러오지 못했습니다. 닫고 다시 시도하세요.'
  }
  finally
  {
    if (form.value === pending) loading.value = false
  }
}

function close()
{
  visible.value = false
  original.value = null
  form.value = {}
}

async function submit()
{
  if (busy.value || !dirty.value) return
  busy.value = true
  message.value = ''
  try
  {
    await updateAccount(changes.value)
    const { id, name, email, avatar } = form.value
    Object.assign(auth.account, { uid: id, name, email, avatar })
    emit('updated', auth.account)
    close()
    toast.add('계정을 수정했습니다.', 'success')
  }
  catch (error)
  {
    switch (error.status)
    {
      case 409:
        message.value = '이미 사용 중인 아이디입니다.'
        break
      case 422:
        message.value = '아이디, 이메일, 아바타 주소의 형식을 확인하세요.'
        break
      default:
        message.value = '계정을 수정하지 못했습니다. 다시 시도하세요.'
    }
  }
  finally
  {
    busy.value = false
  }
}
</script>
