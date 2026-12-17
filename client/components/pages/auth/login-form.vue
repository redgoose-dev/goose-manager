<template>
<form class="login-form" @submit.prevent="onSubmit(!showPassword)">
  <fieldset v-if="showPassword" :disabled="!!processing">
    <legend>로그인 필드</legend>
    <div class="field field--id">
      <p class="field__label">
        <label for="id">아이디</label>
      </p>
      <div class="field__body">
        <FormInput
          ref="$id"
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
  </fieldset>
  <nav class="submit">
    <ButtonBasic
      type="submit"
      :color="processing ? '' : 'key'"
      :rotate-icon="!!processing"
      :disabled="!!processing"
      :icon-left="processing ? 'loader' : (showPassword ? 'power' : 'fingerprint')">
      {{showPassword ? '비밀번호로 로그인' : '패스키로 로그인'}}
    </ButtonBasic>
    <ButtonBasic
      v-if="canUsePasskey"
      type="button"
      class="method-toggle"
      :disabled="!!processing"
      @click="onToggleMethod">
      {{showPassword ? '패스키로 로그인' : '비밀번호로 로그인'}}
    </ButtonBasic>
  </nav>
</form>
</template>

<script setup>
import { reactive, ref, inject, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { authStore } from '@/store/auth.js'
import { ButtonBasic } from '@/components/button/index.js'
import { FormInput } from '@/components/forms/index.js'

import { authenticatePasskey, supportsPasskey, cancelPasskey, passkeyError } from '@/structure/auth/passkey.js'

const props = defineProps({ passkey: Boolean })
const canUsePasskey = props.passkey && supportsPasskey()
const showPassword = ref(!canUsePasskey)
const $id = ref()
const controller = new AbortController()
const toast = inject('toast')
const router = useRouter()
const auth = authStore()
const processing = ref('')
const forms = reactive({
  id: '',
  password: '',
})

onBeforeUnmount(() => {
  controller.abort()
  if (processing.value === 'passkey') cancelPasskey()
})

async function onToggleMethod()
{
  showPassword.value = !showPassword.value
  if (!showPassword.value) return
  await nextTick()
  $id.value.focus()
}

async function onSubmit(usePasskey)
{
  if (processing.value) return
  processing.value = usePasskey ? 'passkey' : 'password'
  try
  {
    if (usePasskey)
    {
      const result = await authenticatePasskey(controller.signal)
      await auth.loginWithPasskey(result, true)
    }
    else
    {
      await auth.login(forms.id, forms.password, true)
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
