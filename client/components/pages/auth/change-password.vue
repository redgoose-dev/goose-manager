<template>
<AccountDialog
  :open="visible"
  title="비밀번호 변경"
  :busy="busy"
  :message="message"
  @close="close"
  @submit="submit">
  <template #description>
    <p>비밀번호를 변경하면 모든 기기에서 로그아웃됩니다. 발급한 공개 토큰은 유지됩니다.</p>
  </template>
  <PasswordFields v-model="password"/>
</AccountDialog>
</template>

<script setup>
import { inject, ref } from 'vue'
import { updateAccount } from '@/structure/auth/account.js'
import AccountDialog from './account-dialog.vue'
import PasswordFields from './password-fields.vue'

const auth = inject('auth')
const visible = ref(false)
const busy = ref(false)
const message = ref('')
const password = ref('')

defineExpose({ open })

function open()
{
  message.value = ''
  visible.value = true
}

function close()
{
  visible.value = false
  password.value = ''
}

async function submit()
{
  if (busy.value) return
  if (!confirm('비밀번호를 변경하고 모든 기기에서 로그아웃할까요?')) return
  busy.value = true
  message.value = ''
  try
  {
    await updateAccount({ password: password.value })
    close()
    auth.endSession()
  }
  catch
  {
    message.value = '비밀번호를 변경하지 못했습니다. 다시 시도하세요.'
  }
  finally
  {
    busy.value = false
  }
}
</script>
