<script setup lang="ts">
import { useVfm, VueFinalModal } from '@final-modal/vue'
import { computed, ref } from 'vue'
import { overlays } from '../../shared/texts'

defineOptions({ inheritAttrs: false })
/** Each one opens the next, up to the `last`. */
const { level = 2, last = 2 } = defineProps<{ level?: number, last?: number }>()

const { closeAll } = useVfm()
const open = ref(false)
const overlayBehavior = computed(() => level < last ? 'persist' : 'auto')
</script>

<template>
  <button type="button" class="button button--primary" @click="open = true">
    Open another
  </button>

  <VueFinalModal
    v-slot="{ close }"
    v-bind="$attrs"
    v-model="open"
    :overlay-behavior="overlayBehavior"
    :content-style="{ '--level': level }"
    class="modal"
    :aria-labelledby="`modal-title-${level}`"
  >
    <h2 :id="`modal-title-${level}`" class="modal__title">
      Modal {{ level }}
    </h2>
    <p class="modal__text">
      {{ overlays[overlayBehavior] }}
    </p>
    <div class="modal__buttons">
      <AnotherModal v-if="level < last" v-bind="$attrs" :level="level + 1" :last="last" />
      <button v-if="level > 2 && level === last" type="button" class="button button--primary" @click="closeAll()">
        Close all
      </button>
      <button type="button" class="button" @click="close()">
        Close
      </button>
    </div>
  </VueFinalModal>
</template>
