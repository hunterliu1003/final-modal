```vue [In the template]
<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'

const show = ref(false)
</script>

<template>
  <button @click="show = true">
    Opening hours
  </button>
  <VueFinalModal
    v-model="show"
    class="center"
    content-class="card"
    content-transition="vfm-fade"
    overlay-transition="vfm-fade"
    aria-labelledby="hours"
  >
    <h2 id="hours">
      Opening hours
    </h2>
    <p>Daily from 10 to 6, on Fridays until 9.</p>
  </VueFinalModal>
</template>
```

```vue [From code]
<script setup lang="ts">
import { useModal } from '@final-modal/vue'
import ConfirmModal from './ConfirmModal.vue'

const { visit } = defineProps<{ visit: string }>()

const { open, close } = useModal({
  component: ConfirmModal,
  attrs: {
    title: 'Cancel your visit?',
    text: 'You get your money back.',
    yes: 'Cancel visit',
    no: 'Keep visit',
    async onConfirm() {
      await fetch(`/visits/${visit}`, { method: 'DELETE' })
      close()
    },
  },
})
</script>

<template>
  <button @click="open()">
    Cancel visit
  </button>
</template>
```
