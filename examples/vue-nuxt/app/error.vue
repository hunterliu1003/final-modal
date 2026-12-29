<script setup lang="ts">
import type { NuxtError } from '#app'
import '~/artwork-page/demo.css'

const { error } = defineProps<{ error: NuxtError }>()

const [title, text] = error.status === 404
  ? ['Nothing hangs here', 'There is no work at this address. Maybe a piece of the link got lost, or the work is on loan.']
  : ['Something fell off the wall', 'We are picking it up. Please try again in a moment.']

useSeoMeta({ title })
</script>

<template>
  <div class="collection">
    <header class="collection__name">
      Atrium
    </header>
    <main class="nothing">
      <div class="nothing__place" />
      <div>
        <h1>{{ title }}</h1>
        <p>{{ text }}</p>
        <NuxtLink to="/" class="button">
          <i class="icon icon--arrow-left" />
          Back to the collection
        </NuxtLink>
      </div>
    </main>
  </div>
</template>
