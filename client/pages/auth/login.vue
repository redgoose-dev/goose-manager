<template>
<Loading v-if="state.loading"/>
<article
  v-else
  :class="[
    'login',
    state.theme.blur && 'login--blur',
    state.theme.image ? 'bg--image' : `bg--gradient-${state.theme.gradient}`,
  ]"
  :style="[
    state.theme.image && `--bg-image: url(${state.theme.image})`,
  ]">
  <div class="login__wrap">
    <header class="login__header">
      <h1>{{state.title}}</h1>
      <p>{{state.description}}</p>
    </header>
    <LoginForm
      v-if="_usePasswordForm"
      :passkey="state.methods.some(item => item.type === 'passkey')"
      class="login__forms"/>
    <p v-else>비밀번호로 로그인할 수 있는 계정이 없습니다.</p>
  </div>
</article>
</template>

<script setup>
import { reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import ServiceError from '@/libs/ServiceError.js'
import { localRequest } from '@/libs/api.js'
import { randomNumber } from '@/libs/strings.js'
import { modalRootClassName } from '@/libs/assets.js'
import LoginForm from '@/components/pages/auth/login-form.vue'
import { Loading } from '@/components/content/index.js'

const state = reactive({
  loading: true,
  title: '',
  description: '',
  methods: [],
  theme: {
    blur: false,
    image: '',
    gradient: 0,
  },
})

const _usePasswordForm = computed(() => state.methods.some(item => item.type === 'password'))

onMounted(async () => {
  try
  {
    controlRoot(true)
    const { data } = await localRequest({
      method: 'post',
      url: '/zone/ready/',
    })
    if (data.preference)
    {
      state.theme.blur = data.preference.blur
      state.theme.image = data.preference.image
      state.theme.gradient = data.preference.gradient === 0 ? randomNumber(1, 10) : Math.min(Math.max(data.preference.gradient, 1), 10)
      state.title = data.preference.title
      state.description = data.preference.description
    }
    state.methods = data.methods || []
  }
  catch (_e)
  {
    let _message = ''
    switch (_e.status)
    {
      case 503:
        _message = 'Service Unavailable'
        break
      default:
        _message = 'Failed to login'
        break
    }
    throw new ServiceError(_message, {
      error: _e,
      status: _e.status || 500,
    })
  }
  finally
  {
    state.loading = false
  }
})
onBeforeUnmount(() => controlRoot(false))

function controlRoot(sw)
{
  document.documentElement.classList[sw ? 'add' : 'remove'](modalRootClassName)
}
</script>

<style src="./login.scss" lang="scss" scoped></style>
