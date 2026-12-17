<template>
<AccountDialog
  :open="!!target"
  title="계정 삭제"
  :submit-label="self ? '내 계정 영구 삭제' : '계정 영구 삭제'"
  danger
  :busy="busy"
  :message="message"
  @close="close"
  @submit="submit">
  <template #description>
    <p>
      <strong>{{target?.uid}}</strong> 계정과 모든 세션, 패스키, 공개 토큰을 영구 삭제합니다.
      이 계정의 토큰으로 연동한 서비스는 작동을 멈춥니다. 공유 콘텐츠는 유지됩니다.
    </p>
    <p v-if="self" class="warning">현재 로그인한 내 계정입니다. 삭제 즉시 로그아웃됩니다.</p>
  </template>
  <CurrentPasswordField v-model="password"/>
</AccountDialog>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import { deleteAccount } from '@/structure/auth/account.js'
import AccountDialog from './account-dialog.vue'
import CurrentPasswordField from './current-password-field.vue'

const emit = defineEmits(['refresh'])
const auth = inject('auth')
const toast = inject('toast')
const target = ref(null)
const self = computed(() => !!target.value && target.value.srl === auth.account?.srl)
const busy = ref(false)
const message = ref('')
const password = ref('')

defineExpose({ open })

function open(account)
{
  message.value = ''
  target.value = account
}

function close()
{
  target.value = null
  password.value = ''
}

async function submit()
{
  if (busy.value || !target.value) return
  busy.value = true
  message.value = ''
  try
  {
    await deleteAccount(target.value.srl, password.value)
    if (self.value) return auth.endSession()
    close()
    toast.add('계정을 삭제했습니다.', 'success')
    emit('refresh')
  }
  catch (error)
  {
    password.value = ''
    switch (error.status)
    {
      case 401:
        message.value = '현재 로그인한 계정의 비밀번호를 확인하세요.'
        break
      case 404:
        message.value = '이미 삭제된 계정입니다.'
        emit('refresh')
        break
      case 409:
        message.value = '마지막 계정은 삭제할 수 없습니다.'
        emit('refresh')
        break
      default:
        message.value = '계정을 삭제하지 못했습니다. 다시 시도하세요.'
    }
  }
  finally
  {
    busy.value = false
  }
}
</script>
