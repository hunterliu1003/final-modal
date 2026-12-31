Both also take the [props and events of `<Transition>`](https://vuejs.org/api/built-in-components.html#transition), for classes with other names or an animation in JavaScript:

```vue
<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'

const show = ref(false)

const spring = {
  css: false,
  onEnter(el: Element, done: () => void) {
    el.animate({ scale: [0.8, 1] }, { duration: 400, easing: 'cubic-bezier(.2, 1.6, .4, 1)' }).onfinish = done
  },
  onLeave(el: Element, done: () => void) {
    el.animate({ opacity: [1, 0] }, { duration: 150 }).onfinish = done
  },
}
</script>

<template>
  <VueFinalModal v-model="show" :content-transition="spring" />
</template>
```
