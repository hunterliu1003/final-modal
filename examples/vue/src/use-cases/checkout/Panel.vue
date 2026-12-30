<script setup lang="ts">
import { useVfm, VueFinalModal } from '@final-modal/vue'
import { computed, ref, useId, useTemplateRef } from 'vue'
import { nudge } from './motion'
import './panel.css'

const { title, status, busy } = defineProps<{
  title: string
  /** What a screen reader says as soon as it changes. */
  status?: string
  /** Meanwhile nothing closes the panel. */
  busy?: boolean
}>()

const id = useId()
const header = useTemplateRef('header')
const { openedModals } = useVfm()

/** How many panels lie on top of this one. One that leaves does not count any more, and keeps its own place in the stack. */
const above = computed<number>((before = 0) => {
  const staying = openedModals.map(modal => modal.value).filter(({ status }) => status.value !== 'closing')
  const index = staying.findIndex(({ modalId }) => modalId.value === id)
  return index < 0 ? before : staying.length - 1 - index
})

/** To close it while it was busy. Each has the status read again. */
const attempts = ref(0)

function onBeforeClose(event: { stop: () => void }) {
  if (!busy)
    return
  event.stop()
  attempts.value++
  nudge(header.value!.parentElement!)
}
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    :modal-id="id"
    class="panel"
    overlay-class="panel__overlay"
    overlay-transition="panel-overlay"
    overlay-behavior="persist"
    content-class="panel__content"
    content-transition="panel"
    :content-style="{ '--above': above }"
    swipe-to-close="right"
    :aria-labelledby="`${id}-title`"
    @before-close="onBeforeClose"
  >
    <div ref="header" class="panel__header">
      <h2 :id="`${id}-title`">
        {{ title }}
      </h2>
      <button type="button" class="icon-button" aria-label="Close" @click="close">
        <i class="icon icon--x" />
      </button>
    </div>
    <div class="panel__body">
      <slot :close />
    </div>
    <div v-if="$slots.footer" class="panel__footer">
      <slot name="footer" :close />
    </div>
    <p class="visually-hidden" role="status">
      <span :key="attempts">{{ status }}</span>
    </p>
  </VueFinalModal>
</template>
