<script setup lang="ts">
import type { Place } from './floating-window'
import { VueFinalModal } from '@final-modal/vue'
import { ref, useId, useTemplateRef, watch } from 'vue'
import { makeFloating } from './floating-window'
import './floating-window.css'

const { title, start, min } = defineProps<{
  title: string
  /** Where it opens first: `100cqw` and `100cqh` are the right and the bottom of the screen. */
  start: Place
  min: { width: string, height: string }
}>()

const open = defineModel<boolean>({ required: true })

const hint = useId()
const bar = useTemplateRef('bar')
const corner = useTemplateRef('corner')
const place = ref(start)
const level = ref(0)

watch(bar, (element, _, onCleanup) => {
  if (!element)
    return
  onCleanup(makeFloating(element, corner.value!, {
    change: next => place.value = { ...place.value, ...next },
    level: next => level.value = next,
  }))
})

/** Without a focus trap, the modal leaves the focus alone. */
let opener: Element | null
watch(open, () => {
  if (open.value) {
    opener = document.activeElement
    bar.value!.focus()
  }
  else if (opener instanceof HTMLElement && bar.value!.closest('.window')!.contains(document.activeElement)) {
    opener.focus()
  }
}, { flush: 'post' })
</script>

<template>
  <VueFinalModal
    v-model="open"
    class="window"
    content-class="window__content"
    :content-style="{
      '--left': place.left,
      '--top': place.top,
      '--width': place.width,
      '--height': place.height,
      '--min-width': min.width,
      '--min-height': min.height,
    }"
    content-transition="window"
    :z-index-fn="() => 100 + level"
    background="interactive"
    :focus-trap="false"
    :lock-scroll="false"
    hide-overlay
    :aria-label="title"
  >
    <!-- Without a tabindex, Safari gives a button that is pressed no focus. The arrow keys need it. -->
    <button ref="bar" type="button" tabindex="0" class="window__bar" :aria-label="`Move ${title}`" :aria-describedby="hint">
      {{ title }}
    </button>
    <button type="button" class="icon-button window__close" :aria-label="`Close ${title}`" @click="open = false">
      <i class="icon icon--x" />
    </button>
    <div class="window__body">
      <slot />
    </div>
    <button ref="corner" type="button" tabindex="0" class="window__corner" :aria-label="`Resize ${title}`" :aria-describedby="hint" />
    <span :id="hint" hidden>With the arrow keys, further with Shift</span>
  </VueFinalModal>
</template>
