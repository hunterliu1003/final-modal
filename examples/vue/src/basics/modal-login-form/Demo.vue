<script setup lang="ts">
import { useModal } from '@final-modal/vue'
import { ref } from 'vue'
import SignInModal from './SignInModal.vue'

const member = ref('')

const { open, close } = useModal({
  component: SignInModal,
  attrs: {
    onSignedIn(email) {
      member.value = email
      close()
    },
  },
})
</script>

<template>
  <main class="stage">
    <h1>{{ member ? 'Welcome back' : 'Members see it first' }}</h1>
    <p>{{ member ? `You are signed in as ${member}.` : 'New exhibitions open a day earlier for you.' }}</p>
    <button type="button" class="button button--primary" @click="member ? member = '' : open()">
      {{ member ? 'Sign out' : 'Sign in' }}
    </button>
  </main>
</template>
