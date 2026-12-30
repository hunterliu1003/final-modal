<script setup lang="ts">
import { useVfm, VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'
import ConfirmModal from '../confirm-modal/ConfirmModal.vue'
import './pick-a-time.css'

const time = ref('12:00')
const group = ref(false)
const showTimes = ref(false)
const showGroupRate = ref(false)
const { closeAll } = useVfm()

function takeGroupRate() {
  group.value = true
  closeAll()
}
</script>

<template>
  <main class="stage">
    <h1>Friday, May 14</h1>
    <p>You come at {{ time }}{{ group ? ', with a group' : '' }}.</p>
    <button type="button" class="button" @click="showTimes = true">
      Change the time
    </button>
  </main>

  <VueFinalModal
    v-model="showTimes"
    class="time"
    overlay-class="time__overlay"
    content-class="time__content"
    overlay-transition="time"
    content-transition="time"
    aria-labelledby="time-title"
  >
    <h2 id="time-title">
      When do you come?
    </h2>
    <p>The rooms are quiet until noon, and fill up after lunch.</p>
    <fieldset class="time__options" aria-labelledby="time-title">
      <label v-for="option in ['10:00', '12:00', '14:00', '16:00']" :key="option">
        <input v-model="time" type="radio" name="time" :value="option">{{ option }}
      </label>
    </fieldset>
    <div class="time__buttons">
      <button type="button" class="button" @click="group ? group = false : showGroupRate = true">
        {{ group ? 'Drop the group rate' : 'Coming as a group?' }}
      </button>
      <button type="button" class="button button--primary" @click="showTimes = false">
        Done
      </button>
    </div>
  </VueFinalModal>

  <ConfirmModal
    v-model="showGroupRate"
    title="Group rate"
    text="From ten people on, a ticket is €14 instead of €18, and a guide shows you around."
    yes="Take the group rate"
    no="Back"
    @confirm="takeGroupRate"
  />
</template>
