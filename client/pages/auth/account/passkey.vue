<template>
<article>
  <Loading v-if="state.loading"/>
  <template v-else-if="state.failure">
    <Empty icon="fingerprint" :title="state.failure"/>
    <Controller>
      <template #right>
        <ButtonBasic icon-left="rotate-ccw" @click="load">다시 불러오기</ButtonBasic>
      </template>
    </Controller>
  </template>
  <template v-else>
    <p v-if="state.items.length" class="items-total">
      총 <strong>{{state.items.length}}개</strong>의 패스키가 등록되어 있습니다.
    </p>
    <ul v-if="state.items.length > 0" class="items">
      <li
        v-for="item in state.items"
        :key="item.srl"
        class="item">
        <Icon name="fingerprint"/>
        <div>
          <h2>{{item.name}}</h2>
          <p class="meta">
            <span>등록일 {{date.format(item.created_at, 'date-dash')}}</span>
            <span>마지막 사용 {{item.last_used_at ? date.format(item.last_used_at, 'date-time') : '기록 없음'}}</span>
          </p>
        </div>
        <nav>
          <ButtonIcon
            type="button"
            title="이름 변경"
            :aria-label="item.name + ' 이름 변경'"
            icon-name="edit"
            color="transparent"
            @click="$rename.open(item)"/>
          <ButtonIcon
            type="button"
            title="패스키 삭제"
            :aria-label="item.name + ' 패스키 삭제'"
            icon-name="trash-2"
            color="transparent"
            class="button-delete"
            @click="$remove.open(item)"/>
        </nav>
      </li>
    </ul>
    <Empty
      v-else
      icon="fingerprint"
      title="No Passkey"
      message="이 도메인에 등록한 패스키가 없습니다."/>
    <Help v-if="!supported" color="error">
      패스키 등록에는 HTTPS 또는 localhost에서 실행되는 WebAuthn 지원 브라우저가 필요합니다.
    </Help>
    <Controller>
      <template #right>
        <ButtonBasic
          color="key"
          icon-left="fingerprint"
          :disabled="!supported"
          @click="$register.open()">
          패스키 등록
        </ButtonBasic>
      </template>
    </Controller>
  </template>
  <RegisterPasskey ref="$register" @refresh="load"/>
  <RenamePasskey ref="$rename" @refresh="load"/>
  <DeletePasskey ref="$remove" @refresh="load"/>
</article>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { dateStore } from '@/store/app.js'
import { getPasskeys, supportsPasskey } from '@/structure/auth/passkey.js'
import { ButtonBasic, ButtonIcon } from '@/components/button/index.js'
import { Loading, Empty } from '@/components/content/index.js'
import { Controller } from '@/components/navigation/index.js'
import { Help } from '@/components/forms/fieldset/index.js'
import Icon from '@/components/icon/index.vue'
import RegisterPasskey from '@/components/pages/auth/register-passkey.vue'
import RenamePasskey from '@/components/pages/auth/rename-passkey.vue'
import DeletePasskey from '@/components/pages/auth/delete-passkey.vue'

const date = dateStore()
const supported = supportsPasskey()
const $register = ref()
const $rename = ref()
const $remove = ref()
const state = reactive({
  items: [],
  loading: true,
  failure: '',
})

onMounted(load)

async function load()
{
  state.loading = true
  state.failure = ''
  try
  {
    state.items = await getPasskeys()
  }
  catch (error)
  {
    state.failure = error.status === 404
      ? '서버에서 패스키가 활성화되지 않았습니다.'
      : '패스키 목록을 불러오지 못했습니다.'
  }
  finally
  {
    state.loading = false
  }
}
</script>

<style src="./common.scss" lang="scss" scoped></style>
