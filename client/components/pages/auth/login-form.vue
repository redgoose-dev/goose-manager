<template>
<form class="login-form" @submit.prevent="onSubmit(false)">
  <fieldset :disabled="!!processing">
    <legend>로그인 필드</legend>
    <div class="field field--id">
      <p class="field__label">
        <label for="id">아이디</label>
      </p>
      <div class="field__body">
        <FormInput
          type="text"
          name="id"
          id="id"
          v-model="forms.id"
          placeholder="아이디를 입력해주세요."
          :required="true"/>
      </div>
    </div>
    <div class="field field--password">
      <p class="field__label">
        <label for="password">비밀번호</label>
      </p>
      <div class="field__body">
        <FormInput
          type="password"
          name="password"
          id="password"
          v-model="forms.password"
          placeholder="비밀번호를 입력해주세요."
          :required="true"/>
      </div>
    </div>
    <div class="field field--save">
      <p class="save-auth">
        <FormCheckbox
          name="save-auth"
          id="save-auth"
          v-model="forms.save"
          size="small"/>
        <label for="save-auth">로그인정보 저장하기</label>
      </p>
    </div>
  </fieldset>
  <nav class="submit">
    <ButtonBasic
      type="submit"
      :color="processing ? '' : 'key'"
      :rotate-icon="processing === 'password'"
      :disabled="!!processing"
      :icon-left="processing === 'password' ? 'loader' : 'power'">
      로그인
    </ButtonBasic>
    <ButtonBasic
      v-if="passkey && supported"
      type="button"
      :disabled="!!processing"
      :rotate-icon="processing === 'passkey'"
      :icon-left="processing === 'passkey' ? 'loader' : 'fingerprint'"
      @click="onSubmit(true)">
      패스키로 로그인
    </ButtonBasic>
  </nav>
</form>
</template>

<script setup>
import { reactive, ref, inject, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { authStore } from '../../../store/auth.js'
import { ButtonBasic } from '../../button/index.js'
import { FormCheckbox, FormInput } from '../../forms/index.js'

import { authenticatePasskey, supportsPasskey, cancelPasskey, passkeyError } from '@/structure/auth/passkey.js'

defineProps({ passkey: Boolean })
const supported = supportsPasskey()
const controller = new AbortController()
const toast = inject('toast')
const router = useRouter()
const auth = authStore()
const processing = ref('')
const forms = reactive({
  id: '',
  password: '',
  save: true,
})

onBeforeUnmount(() => {
  controller.abort()
  if (processing.value === 'passkey') cancelPasskey()
})

async function onSubmit(usePasskey)
{
  if (processing.value) return
  processing.value = usePasskey ? 'passkey' : 'password'
  try
  {
    if (usePasskey)
    {
      const result = await authenticatePasskey(controller.signal)
      await auth.loginWithPasskey(result, forms.save)
    }
    else
    {
      await auth.login(forms.id, forms.password, forms.save)
    }
    await router.replace('/')
  }
  catch (error)
  {
    if (!controller.signal.aborted)
      toast.add(usePasskey ? passkeyError(error, true) : '로그인하지 못했습니다.', 'error')
  }
  finally
  {
    processing.value = ''
  }
}
</script>

<style src="./login-form.scss" lang="scss" scoped></style>
