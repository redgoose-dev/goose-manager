<template>
<Field label="내 비밀번호" for="current-password">
  <FormInput
    id="current-password"
    type="password"
    v-model="password"
    required
    autocomplete="current-password"
    :placeholder="auth.account?.uid + ' 계정의 현재 비밀번호'"
    style="--input-width: 240px"/>
</Field>
</template>

<script setup>
import { inject } from 'vue'
import { Field } from '@/components/forms/fieldset/index.js'
import { FormInput } from '@/components/forms/index.js'

const auth = inject('auth')
const password = defineModel({ type: String, required: true })
</script>
