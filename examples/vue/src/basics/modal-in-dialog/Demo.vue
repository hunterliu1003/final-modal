<script setup lang="ts">
import { VueFinalDialog } from '@final-modal/vue'
import { ref } from 'vue'
import ConfirmModal from '../confirm-modal/ConfirmModal.vue'
import './tour-dialog.css'

const tour = [
  { title: 'The Unicorn Rests in a Garden', room: 'West Wing 1' },
  { title: 'Under the Wave off Kanagawa', room: 'East Wing 2' },
  { title: 'Wheat Field with Cypresses', room: 'North Hall 1' },
]

const stops = ref(tour)
const showTour = ref(false)
const asking = ref(false)

function removeAll() {
  stops.value = []
  asking.value = false
}
</script>

<template>
  <main class="stage">
    <h1>Your tour</h1>
    <p>{{ stops.length }} stops</p>
    <button type="button" class="button" @click="showTour = true">
      See the stops
    </button>
  </main>

  <VueFinalDialog v-model="showTour" class="tour-dialog" aria-labelledby="tour-title">
    <!-- It takes the focus, or the browser would scroll to the first button. -->
    <h2 id="tour-title" tabindex="-1" autofocus>
      Your tour
    </h2>
    <ol v-if="stops.length">
      <li v-for="{ title, room } in stops" :key="title">
        <span class="work-title">{{ title }}</span>
        <span class="muted">{{ room }}</span>
      </li>
    </ol>
    <p v-else class="muted">
      No stops yet.
    </p>
    <div class="tour-dialog__buttons">
      <button type="button" class="button" @click="stops.length ? asking = true : stops = tour">
        {{ stops.length ? 'Remove all stops' : 'Put them back' }}
      </button>
      <button type="button" class="button button--primary" @click="showTour = false">
        Done
      </button>
    </div>
  </VueFinalDialog>

  <ConfirmModal
    v-model="asking"
    title="Remove all stops?"
    text="You start again with an empty tour."
    yes="Remove all"
    no="Keep them"
    danger
    @confirm="removeAll"
  />
</template>
