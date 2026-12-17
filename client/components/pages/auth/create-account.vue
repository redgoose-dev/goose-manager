<template>
<AccountDialog
  :open="visible"
  title="계정 추가"
  :busy="busy"
  :message="message"
  @close="close"
  @submit="submit">
  <template #description>
    <p>이름, 이메일, 아바타는 선택 사항입니다.</p>
  </template>
  <AccountFields :form="form"/>
  <PasswordFields v-model="form.password"/>
  <CurrentPasswordField v-model="form.current_password"/>
</AccountDialog>
</template>

<script setup>
import { inject, ref } from 'vue'
import { createAccount } from '@/structure/auth/account.js'
import AccountDialog from './account-dialog.vue'
import AccountFields from './account-fields.vue'
import PasswordFields from './password-fields.vue'
import CurrentPasswordField from './current-password-field.vue'

const emit = defineEmits(['created'])
const toast = inject('toast')
const visible = ref(false)
const busy = ref(false)
const message = ref('')
const form = ref({})

defineExpose({ open })

function open()
{
  form.value = {
    id: '',
    name: '',
    email: '',
    avatar: '',
    password: '',
    current_password: '',
  }
  message.value = ''
  visible.value = true
}

function close()
{
  visible.value = false
  form.value = {}
}

async function submit()
{
  if (busy.value) return
  busy.value = true
  message.value = ''
  try
  {
    await createAccount(form.value)
    close()
    toast.add('계정을 추가했습니다.', 'success')
    emit('created')
  }
  catch (error)
  {
    form.value.current_password = ''
    switch (error.status)
    {
      case 401:
        message.value = '현재 로그인한 계정의 비밀번호를 확인하세요.'
        break
      case 409:
        message.value = '이미 사용 중인 아이디입니다.'
        break
      case 422:
        message.value = '아이디, 이메일, 아바타 주소의 형식을 확인하세요.'
        break
      default:
        message.value = '계정을 추가하지 못했습니다. 다시 시도하세요.'
    }
  }
  finally
  {
    busy.value = false
  }
}
</script>
