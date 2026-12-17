<template>
<article>
  <Loading v-if="loading"/>
  <ButtonBasic
    v-else-if="!accounts.length"
    icon-left="rotate-ccw"
    @click="load">
    계정 목록 다시 불러오기
  </ButtonBasic>
  <template v-else>
    <p class="items-total">
      총 <strong>{{accounts.length}}개</strong>의 계정이 등록되어 있습니다.
    </p>
    <ul class="items">
      <li v-for="item in accounts" :key="item.srl" class="item">
        <img
          v-if="item.avatar"
          :key="item.avatar"
          :src="item.avatar"
          alt=""
          class="avatar"
          @error="item.avatar = ''"/>
        <Icon v-else name="user"/>
        <div>
          <h2>{{item.uid}}<span v-if="item.srl === auth.account?.srl" class="me">내 계정</span></h2>
          <p class="meta">
            <span v-if="item.name">{{item.name}}</span>
            <span>등록일 {{date.format(item.created_at, 'date-dash')}}</span>
          </p>
        </div>
        <nav>
          <template v-if="item.srl === auth.account?.srl">
            <ButtonIcon
              type="button"
              title="계정 수정"
              icon-name="edit"
              color="transparent"
              @click="$edit.open()"/>
            <ButtonIcon
              type="button"
              title="비밀번호 변경"
              icon-name="lock-keyhole"
              color="transparent"
              @click="$password.open()"/>
          </template>
          <ButtonIcon
            type="button"
            title="계정 삭제"
            :aria-label="item.uid + ' 계정 삭제'"
            icon-name="trash-2"
            color="transparent"
            class="button-delete"
            :disabled="accounts.length === 1"
            @click="$remove.open(item)"/>
        </nav>
      </li>
    </ul>
  </template>
  <Controller v-if="!loading">
    <template #right>
      <ButtonBasic
        color="key"
        icon-left="plus"
        @click="$create.open()">
        계정 추가
      </ButtonBasic>
    </template>
  </Controller>
  <CreateAccount ref="$create" @created="load"/>
  <EditAccount ref="$edit" @updated="updateItem"/>
  <ChangePassword ref="$password"/>
  <DeleteAccount ref="$remove" @refresh="load"/>
</article>
</template>

<script setup>
import { ref, inject, onMounted } from 'vue'
import { getAccounts } from '@/structure/auth/account.js'
import { dateStore } from '@/store/app.js'
import { ButtonBasic, ButtonIcon } from '@/components/button/index.js'
import { Controller } from '@/components/navigation/index.js'
import { Loading } from '@/components/content/index.js'
import Icon from '@/components/icon/index.vue'
import CreateAccount from '@/components/pages/auth/create-account.vue'
import EditAccount from '@/components/pages/auth/edit-account.vue'
import ChangePassword from '@/components/pages/auth/change-password.vue'
import DeleteAccount from '@/components/pages/auth/delete-account.vue'

const auth = inject('auth')
const toast = inject('toast')
const date = dateStore()
const $create = ref()
const $edit = ref()
const $password = ref()
const $remove = ref()
const loading = ref(true)
const accounts = ref([])

onMounted(load)

async function load()
{
  loading.value = true
  try
  {
    accounts.value = await getAccounts()
  }
  catch
  {
    accounts.value = []
    toast.add('계정 목록을 불러오지 못했습니다.', 'error')
  }
  finally
  {
    loading.value = false
  }
}

function updateItem({ srl, uid, name, avatar })
{
  const item = accounts.value.find(account => account.srl === srl)
  if (item) Object.assign(item, { uid, name, avatar })
}
</script>

<style src="./common.scss" lang="scss" scoped></style>
