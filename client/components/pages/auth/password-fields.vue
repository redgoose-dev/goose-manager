<template>
<Field label="새 비밀번호" for="new-password">
  <FormInput
    id="new-password"
    v-model="password"
    type="password"
    autocomplete="new-password"
    required
    placeholder="새 비밀번호를 입력하세요."
    style="--input-width: 240px"/>
</Field>
<Field label="비밀번호 확인" for="confirm-password">
  <FormInput
    ref="confirmInput"
    id="confirm-password"
    v-model="confirmation"
    type="password"
    autocomplete="new-password"
    required
    placeholder="같은 비밀번호를 다시 입력하세요."
    style="--input-width: 240px"/>
</Field>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Field } from '@/components/forms/fieldset/index.js'
import { FormInput } from '@/components/forms/index.js'

const password = defineModel({ type: String, required: true })
const confirmation = ref('')
const confirmInput = ref()
function validate()
{
  confirmInput.value?.$el.setCustomValidity(
    confirmation.value === password.value ? '' : '비밀번호가 일치하지 않습니다.')
}
watch([password, confirmation], validate)
</script>
