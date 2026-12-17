<template>
<AccountDialog
  :open="state.open"
  title="패스키 등록"
  :busy="state.busy"
  :disabled="!valid"
  :message="state.message"
  @close="close"
  @submit="submit">
  <template #description>
    <p>기억하기 쉬운 이름과 현재 비밀번호를 입력한 뒤 기기의 인증 안내를 따르세요.</p>
  </template>
  <Field label="패스키 이름" for="register-name">
    <FormInput
      id="register-name"
      v-model="forms.name"
      required
      :maxlength="100"
      placeholder="예: 업무용 MacBook"
      style="--input-width: 320px"/>
  </Field>
  <Field label="현재 비밀번호" for="register-password">
    <FormInput
      id="register-password"
      type="password"
      v-model="forms.password"
      required
      autocomplete="current-password"
      placeholder="현재 비밀번호를 입력하세요."
      style="--input-width: 240px"/>
  </Field>
</AccountDialog>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, reactive } from 'vue'
import { registerPasskey, cancelPasskey, passkeyError } from '@/structure/auth/passkey.js'
import { Field } from '@/components/forms/fieldset/index.js'
import { FormInput } from '@/components/forms/index.js'
import AccountDialog from './account-dialog.vue'

const emit = defineEmits(['refresh'])
const toast = inject('toast')
const controller = new AbortController()
const state = reactive({
  open: false,
  busy: false,
  message: '',
})
const forms = reactive({
  name: '',
  password: '',
})
const valid = computed(() => !!forms.name.trim() && !!forms.password)

defineExpose({ open })

onBeforeUnmount(() => {
  controller.abort()
  if (state.busy) cancelPasskey()
})

function open()
{
  state.message = ''
  state.open = true
}

function close()
{
  state.open = false
  forms.name = ''
  forms.password = ''
}

async function submit()
{
  if (state.busy || !valid.value) return
  state.busy = true
  state.message = ''
  try
  {
    await registerPasskey(forms.name, forms.password, controller.signal)
  }
  catch (error)
  {
    if (controller.signal.aborted) return
    state.message = passkeyError(error)
    if (error.status === 404) emit('refresh')
    return
  }
  finally
  {
    state.busy = false
    forms.password = ''
  }
  if (controller.signal.aborted) return
  close()
  toast.add('패스키 등록 완료', 'success')
  emit('refresh')
}
</script>
