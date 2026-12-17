<template>
<AccountDialog
  :open="!!state.target"
  title="이름 변경"
  :busy="state.busy"
  :disabled="!valid"
  :message="state.message"
  @close="close"
  @submit="submit">
  <template #description>
    <p>목록에서 이 패스키를 구분할 이름을 입력하세요.</p>
  </template>
  <Field label="패스키 이름" for="rename-name">
    <FormInput
      id="rename-name"
      v-model="state.name"
      required
      :maxlength="100"
      placeholder="예: 업무용 MacBook"
      style="--input-width: 320px"/>
  </Field>
</AccountDialog>
</template>

<script setup>
import { computed, inject, reactive } from 'vue'
import { renamePasskey, passkeyError } from '@/structure/auth/passkey.js'
import { Field } from '@/components/forms/fieldset/index.js'
import { FormInput } from '@/components/forms/index.js'
import AccountDialog from './account-dialog.vue'

const emit = defineEmits(['refresh'])
const toast = inject('toast')
const state = reactive({
  target: null,
  name: '',
  busy: false,
  message: '',
})
const valid = computed(() => {
  const name = state.name.trim()
  return !!state.target && !!name && name !== state.target.name
})

defineExpose({ open })

function open(item)
{
  state.target = item
  state.name = item.name
  state.message = ''
}

function close()
{
  state.target = null
  state.name = ''
}

async function submit()
{
  if (state.busy || !valid.value) return
  state.busy = true
  state.message = ''
  try
  {
    await renamePasskey(state.target.srl, state.name)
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
  }
  close()
  toast.add('이름 변경 완료', 'success')
  emit('refresh')
}
</script>
