<script setup lang="ts">
import { VueFinalDialog } from '@final-modal/vue'
import { ref } from 'vue'
import { hours } from './hours'
import './hours-dialog.css'

const show = ref(false)
const remind = ref(false)

function onClose(event: Event) {
  const dialog = event.target as HTMLDialogElement
  if (dialog.returnValue)
    remind.value = dialog.returnValue === 'yes'
  /** The browser keeps it, also when Esc closes the dialog the next time. */
  dialog.returnValue = ''
}
</script>

<template>
  <main class="stage">
    <h1>Come and see us</h1>
    <p role="status">
      {{ remind ? 'We remind you 30 minutes before we close.' : 'We are open six days a week.' }}
    </p>
    <button type="button" class="button" @click="show = true">
      Opening hours
    </button>
  </main>

  <VueFinalDialog v-model="show" class="hours-dialog" closedby="any" aria-labelledby="hours-title" @close="onClose">
    <!-- It takes the focus, or the browser would scroll to the first button. -->
    <h2 id="hours-title" tabindex="-1" autofocus>
      Opening hours
    </h2>
    <dl>
      <div v-for="{ days, open } in hours" :key="days">
        <dt>{{ days }}</dt>
        <dd>{{ open }}</dd>
      </div>
    </dl>
    <form method="dialog">
      <p>Shall we remind you before we close?</p>
      <div class="hours-dialog__buttons">
        <button class="button" value="no">
          No, thanks
        </button>
        <button class="button button--primary" value="yes">
          Remind me
        </button>
      </div>
    </form>
  </VueFinalDialog>
</template>
