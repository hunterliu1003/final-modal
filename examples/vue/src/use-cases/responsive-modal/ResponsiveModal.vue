<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue'
import './responsive-modal.css'

const { title, description } = defineProps<{
  title: string
  description?: string
}>()

const open = defineModel<boolean>()

const id = useId()
const body = useTemplateRef('body')

/** Whether it is a dialog, for what CSS cannot decide. */
const wide = ref(false)
onMounted(() => {
  const query = matchMedia('(width >= 48rem)')
  const follow = () => wide.value = query.matches
  follow()
  query.addEventListener('change', follow)
  onBeforeUnmount(() => query.removeEventListener('change', follow))
})
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    v-model="open"
    class="responsive-modal"
    overlay-class="responsive-modal__overlay"
    content-class="responsive-modal__content"
    overlay-transition="responsive-modal-overlay"
    :content-transition="wide ? 'responsive-modal-dialog' : 'responsive-modal-sheet'"
    :swipe-to-close="wide ? 'none' : 'down'"
    :focus-trap="{ initialFocus: () => body!.focus({ preventScroll: true }) }"
    :aria-labelledby="id"
    :aria-describedby="description && `${id}-description`"
  >
    <div class="responsive-modal__header">
      <h2 :id>
        {{ title }}
      </h2>
      <p v-if="description" :id="`${id}-description`">
        {{ description }}
      </p>
      <button type="button" class="icon-button" aria-label="Close" @click="close()">
        <i class="icon icon--x" />
      </button>
    </div>
    <div ref="body" class="responsive-modal__body" tabindex="0">
      <slot />
    </div>
    <div v-if="$slots.footer" class="responsive-modal__footer">
      <slot name="footer" />
    </div>
  </VueFinalModal>
</template>
