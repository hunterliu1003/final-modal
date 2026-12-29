<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref, useId, useTemplateRef } from 'vue'
import { signIn } from './members'
import './sign-in.css'

const emit = defineEmits<{ signedIn: [email: string] }>()

const id = useId()
const emailField = useTemplateRef('emailField')
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function submit() {
  if (busy.value)
    return
  busy.value = true
  error.value = ''
  try {
    await signIn(email.value, password.value)
    emit('signedIn', email.value)
  }
  catch (reason) {
    busy.value = false
    error.value = (reason as Error).message
    emailField.value?.focus()
  }
}
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="sign-in"
    overlay-class="sign-in__overlay"
    content-class="sign-in__content"
    overlay-transition="sign-in"
    content-transition="sign-in"
    :focus-trap="{ initialFocus: () => emailField! }"
    :aria-labelledby="`${id}-title`"
  >
    <form @submit.prevent="submit">
      <div class="sign-in__header">
        <h2 :id="`${id}-title`">
          Sign in to Atrium
        </h2>
        <button type="button" class="icon-button" aria-label="Close" @click="close()">
          <i class="icon icon--x" />
        </button>
      </div>
      <p class="muted">
        Try any address and password. Only nobody@example.com fails.
      </p>
      <label class="field">
        <span>Email</span>
        <input ref="emailField" v-model="email" type="email" required autocomplete="username" :aria-invalid="!!error" :aria-describedby="`${id}-error`">
      </label>
      <p v-if="error" :id="`${id}-error`" class="sign-in__error" role="alert">
        {{ error }}
      </p>
      <label class="field">
        <span>Password</span>
        <input v-model="password" type="password" required autocomplete="current-password">
      </label>
      <button type="submit" class="button button--primary" :aria-disabled="busy">
        {{ busy ? 'Signing in' : 'Sign in' }}
      </button>
    </form>
  </VueFinalModal>
</template>
