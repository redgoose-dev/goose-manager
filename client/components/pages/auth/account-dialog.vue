<template>
<Teleport to="#modals">
  <Modal
    :open="open"
    shortcut
    @close="close">
    <ModalWindow scroll class="account-window">
      <form @submit.prevent="emit('submit')">
        <header>
          <h1>{{title}}</h1>
          <slot name="description"/>
        </header>
        <Fieldset :disabled="busy">
          <slot/>
        </Fieldset>
        <p
          v-if="message"
          class="warning"
          role="alert">{{message}}</p>
        <Controller>
          <template #center>
            <ButtonBasic
              icon-left="x"
              :disabled="busy"
              @click="close">
              취소
            </ButtonBasic>
            <ButtonBasic
              type="submit"
              :disabled="busy || disabled"
              :color="danger ? 'error' : 'key'"
              :icon-left="busy ? 'loader' : (danger ? 'trash-2' : 'check')"
              :rotate-icon="busy">
              {{busy ? '처리 중…' : submitLabel || title}}
            </ButtonBasic>
          </template>
        </Controller>
      </form>
    </ModalWindow>
  </Modal>
</Teleport>
</template>

<script setup>
import { Modal, ModalWindow } from '@/components/modal/index.js'
import { Fieldset } from '@/components/forms/fieldset/index.js'
import { Controller } from '@/components/navigation/index.js'
import { ButtonBasic } from '@/components/button/index.js'

const props = defineProps({
  open: Boolean,
  title: String,
  submitLabel: String,
  danger: Boolean,
  busy: Boolean,
  disabled: Boolean,
  message: String,
})
const emit = defineEmits(['submit', 'close'])

function close()
{
  if (!props.busy) emit('close')
}
</script>

<style lang="scss" scoped>
.account-window {
  --modal-window-width: calc(100dvw - (var(--size-side-padding) * 2));
  --modal-window-max-width: 680px;
  --modal-window-max-height: 92dvh;
  padding: 40px;
}
header {
  h1 {
    margin: 0;
    line-height: 1.05;
    font-weight: 800;
    letter-spacing: -.5px;
    font-size: 30px;
  }
  :slotted(p) {
    margin: 6px 0 0;
    line-height: 1.5;
    font-size: 12px;
    overflow-wrap: anywhere;
  }
}
.fieldset {
  margin: 30px 0 0;
  --field-label-width: 120px;
}
.warning, :slotted(.warning) {
  color: var(--color-error);
  font-size: 13px;
}
</style>
