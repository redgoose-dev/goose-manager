<template>
<AccountDialog
  :open="!!state.target"
  title="패스키 삭제"
  danger
  :busy="state.busy"
  :disabled="!state.password"
  :message="state.message"
  @close="close"
  @submit="submit">
  <template #description>
    <p>
      <strong>{{state.target?.name}}</strong> 패스키로 더 이상 로그인할 수 없습니다.
      이미 로그인한 기기의 세션과 비밀번호 로그인은 유지됩니다.
    </p>
  </template>
  <Field label="현재 비밀번호" for="delete-password">
    <FormInput
      id="delete-password"
      type="password"
      v-model="state.password"
      required
      autocomplete="current-password"
      placeholder="현재 비밀번호를 입력하세요."
      style="--input-width: 240px"/>
  </Field>
</AccountDialog>
</template>

<script setup>
import { inject, reactive } from 'vue'
import { deletePasskey, passkeyError } from '@/structure/auth/passkey.js'
import { Field } from '@/components/forms/fieldset/index.js'
import { FormInput } from '@/components/forms/index.js'
import AccountDialog from './account-dialog.vue'

const emit = defineEmits(['refresh'])
const toast = inject('toast')
const state = reactive({
  target: null,
  password: '',
  busy: false,
  message: '',
})

defineExpose({ open })

function open(item)
{
  state.target = item
  state.message = ''
}

function close()
{
  state.target = null
  state.password = ''
}

async function submit()
{
  if (state.busy || !state.target || !state.password) return
  state.busy = true
  state.message = ''
  try
  {
    await deletePasskey(state.target.srl, state.password)
  }
  catch (error)
  {
    state.message = passkeyError(error)
    if (error.status === 404) emit('refresh')
    return
  }
  finally
  {
    state.busy = false
    state.password = ''
  }
  close()
  toast.add('패스키 삭제 완료', 'success')
  emit('refresh')
}
</script>
