<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { autoHeight } from '../../lib/auto-height'
import { showField } from '../../lib/show-field'
import { followKeyboard } from './keyboard'
import './steps-dialog.css'

const { title, steps } = defineProps<{
  /** Names the dialog. */
  title: string
  /** Each has a slot with its name. The last one is the end: it is not counted, and nothing goes back from it. */
  steps: { name: string, heading: string }[]
  /** What the button that goes on says. */
  action: string
}>()

const emit = defineEmits<{ next: [] }>()
defineSlots<Record<string, () => unknown>>()

const step = defineModel<number>('step', { required: true })
const count = computed(() => steps.length - 1)
const ended = computed(() => step.value === count.value)

const id = useId()
const heading = () => document.getElementById(`${id}-${step.value}`)!
let movedAt = 0
watch(step, () => {
  movedAt = performance.now()
  heading().focus()
}, { flush: 'post' })

/** The second press of a double one was meant for the step before, not for what lies under the finger now. A key has no `detail`. */
function dropSecondPress(event: MouseEvent) {
  if (event.detail && performance.now() - movedAt < 300) {
    event.preventDefault()
    event.stopPropagation()
  }
}

const box = useTemplateRef('box')
const panels = useTemplateRef('panels')
watch([box, panels], ([box, panels], _, onCleanup) => {
  if (box && panels)
    onCleanup(autoHeight(box, panels))
})

/** Goes on, or to the first field in which the step found something wrong. */
async function goOn() {
  const from = step.value
  emit('next')
  await nextTick()
  if (step.value === from)
    panels.value!.querySelector<HTMLElement>('[data-place="here"] :is(input[aria-invalid="true"], [aria-invalid="true"] input:enabled)')?.focus()
}

/** Where it is a sheet, it can be swiped away. The styles change at the same width. */
const isSheet = ref(false)
const mounted = new AbortController()
onMounted(() => {
  const phone = window.matchMedia('(max-width: 40rem)')
  const follow = () => isSheet.value = phone.matches
  follow()
  phone.addEventListener('change', follow, { signal: mounted.signal })
  followKeyboard(mounted.signal)
})
onBeforeUnmount(() => mounted.abort())
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="steps"
    overlay-class="steps__overlay"
    content-class="steps__content"
    overlay-transition="steps-overlay"
    content-transition="steps"
    overlay-behavior="persist"
    :swipe-to-close="isSheet ? 'down' : 'none'"
    :focus-trap="{ initialFocus: heading }"
    :aria-label="title"
  >
    <form novalidate @click.capture="dropSecondPress" @submit.prevent="ended ? close() : goOn()" @focusin="showField">
      <div class="steps__bar">
        <button v-if="step && !ended" type="button" class="icon-button steps__back" aria-label="Back" @click="step--">
          <i class="icon icon--chevron-left" />
        </button>
        <span v-if="!ended" :id="`${id}-count`" class="steps__count" :style="{ '--progress': (step + 1) / count }">Step {{ step + 1 }} of {{ count }}</span>
        <button type="button" class="icon-button steps__close" aria-label="Close" @click="close()">
          <i class="icon icon--x" />
        </button>
      </div>

      <div ref="box" class="steps__box">
        <div ref="panels" class="steps__panels">
          <div
            v-for="({ name, heading: text }, index) in steps"
            :key="name"
            class="steps__panel"
            :data-place="index < step ? 'before' : index > step ? 'after' : 'here'"
            :inert="index !== step"
          >
            <h2 :id="`${id}-${index}`" tabindex="-1" :aria-describedby="`${id}-count`">
              {{ text }}
            </h2>
            <slot :name />
          </div>
        </div>
      </div>

      <div class="steps__foot">
        <output class="steps__summary"><slot name="summary" /></output>
        <button class="button button--primary">
          {{ action }}
        </button>
      </div>
    </form>
  </VueFinalModal>
</template>
