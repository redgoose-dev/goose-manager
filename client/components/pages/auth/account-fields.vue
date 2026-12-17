<template>
<Field label="아이디" for="account-id">
  <FormInput
    id="account-id"
    v-model="form.id"
    required
    pattern="[a-zA-Z0-9_\-]+"
    autocomplete="username"
    placeholder="영문, 숫자, 밑줄, 하이픈"
    style="--input-width: 200px"/>
</Field>
<Field label="이름" for="account-name">
  <FormInput
    id="account-name"
    v-model="form.name"
    placeholder="표시 이름"
    style="--input-width: 240px"/>
</Field>
<Field label="이메일" for="account-email">
  <FormInput
    id="account-email"
    type="email"
    v-model="form.email"
    :required="emailRequired"
    placeholder="name@example.com"
    style="--input-width: 360px"/>
</Field>
<Field label="아바타 URL" for="account-avatar">
  <FormInput
    id="account-avatar"
    type="url"
    pattern="https?://.+"
    v-model="form.avatar"
    placeholder="https://example.com/avatar.png"/>
</Field>
</template>

<script setup>
import { Field } from '@/components/forms/fieldset/index.js'
import { FormInput } from '@/components/forms/index.js'

defineProps({ form: Object, emailRequired: Boolean })
</script>
