# @final-modal/vue

Modals and dialogs for Vue 3 and Nuxt: focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code. You write the markup and the styles.

This is [vue-final-modal](https://www.npmjs.com/package/vue-final-modal) under its new name. [Moving to it](https://vue.final-modal.org/get-started/guide/migration-guide) takes a change of the imports.

[Documentation](https://vue.final-modal.org) · [Use cases](https://vue.final-modal.org/use-cases) · [Changelog](https://github.com/hunterliu1003/final-modal/blob/master/packages/vue/CHANGELOG.md)

## Install

```sh
npm install @final-modal/vue@beta
```

It is in beta: please [tell us](https://github.com/hunterliu1003/final-modal/issues) what does not work.

Install the plugin, and import the stylesheet. It is small, and sits in the cascade layer `vfm`, so that your own styles win:

```ts
import { createVfm } from '@final-modal/vue'
import { createApp } from 'vue'
import App from './App.vue'
import '@final-modal/vue/style.css'

createApp(App).use(createVfm()).mount('#app')
```

With Tailwind CSS, declare the layer first: `@layer vfm;` above `@import "tailwindcss";`.

In Nuxt, the module does both, and imports the components and the composables for you:

```ts
export default defineNuxtConfig({
  modules: ['@final-modal/vue/nuxt'],
})
```

## Declare a modal

```vue
<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'
import { ref } from 'vue'

const show = ref(false)
</script>

<template>
  <button @click="show = true">
    Edit profile
  </button>
  <VueFinalModal v-model="show" class="center" content-class="card" aria-labelledby="edit-profile">
    <h2 id="edit-profile">
      Edit profile
    </h2>
    <button @click="show = false">
      Done
    </button>
  </VueFinalModal>
</template>

<style>
.center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.card {
  padding: 1.5rem;
  border-radius: 0.75rem;
  background: Canvas;
}
</style>
```

## Open one from code

Put `<ModalsContainer />` once at the root of the app. It renders the modals that `useModal()` opens:

```vue
<!-- DeleteFile.vue -->
<script setup lang="ts">
import { VueFinalModal } from '@final-modal/vue'

defineProps<{ file: string }>()
const emit = defineEmits<{ delete: [] }>()
</script>

<template>
  <VueFinalModal v-slot="{ close }" class="center" content-class="card" aria-label="Delete a file">
    <p>Delete {{ file }}?</p>
    <button @click="close()">
      Cancel
    </button>
    <button @click="emit('delete')">
      Delete
    </button>
  </VueFinalModal>
</template>
```

```vue
<script setup lang="ts">
import { useModal } from '@final-modal/vue'
import DeleteFile from './DeleteFile.vue'

const { open, close } = useModal({
  component: DeleteFile,
  attrs: {
    file: 'notes.txt',
    onDelete() {
      close()
    },
  },
})
</script>

<template>
  <button @click="() => open()">
    Delete
  </button>
</template>
```

`VueFinalDialog` is the same for the native `<dialog>`.

## License

MIT
