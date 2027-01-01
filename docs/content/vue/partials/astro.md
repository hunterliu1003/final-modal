## Set it up

```bash
npx astro add vue
npm install $[install]
```

Every island of Vue is an app of its own. Give them all the same `vfm`, so that they know of each other's modals:

::code-group
```ts [src/vue.ts]
import type { App } from 'vue'
import { createVfm } from '@final-modal/vue'

export const vfm = createVfm()

export default (app: App) => app.use(vfm)
```

```js [astro.config.mjs]
import vue from '@astrojs/vue'
import { defineConfig } from 'astro/config'

export default defineConfig({
  integrations: [vue({ appEntrypoint: '/src/vue' })],
})
```
::

## An island with a modal

The stylesheet goes into the page. So can the text of the modal: Astro renders it, and the island gets it as its slot.

::code-group
```astro [src/pages/index.astro]
---
import OpeningHours from '../components/OpeningHours.vue'
import '@final-modal/vue/style.css'
---

<OpeningHours client:load>
  <h2 id="hours">Opening hours</h2>
  <p>Daily from 10 to 6, on Fridays until 9.</p>
</OpeningHours>
```

```vue [src/components/OpeningHours.vue]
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
    modal-id="opening-hours"
    class="center"
    content-class="card"
    aria-labelledby="hours"
  >
    <slot />
  </VueFinalModal>
</template>
```
::

## Open it from the page

A script of the page opens a modal by its [`modalId`](/api/components/vue-final-modal#modalid-optional), as soon as the island has loaded:

```astro [src/pages/index.astro]
<button id="hours-link">When are you open?</button>

<script>
  import { vfm } from '../vue'

  document.getElementById('hours-link')!.addEventListener('click', () => vfm.open('opening-hours'))
</script>
```

[`useModal()`](/api/composables/use-modal) works in every island. The container for its modals goes into the page once, and needs no component around it:

```astro [src/pages/index.astro]
---
import { ModalsContainer } from '@final-modal/vue'
---

<ModalsContainer client:load />
```

## Open from the start

Astro leaves out what Vue teleports. A modal that is open from the start is not in the HTML, then, and shows once its island has loaded. With `:teleport-to="false"` the server sends it, in the place of the island.

## Page transitions

With `<ClientRouter />`, the modal of an island goes with its page, and the next page scrolls again. Two kinds would outlive the page, and come back or never open again: the modals of a `useModal()` in a module or a script, and the modals in an island that you keep by `transition:persist`. Close them before Astro swaps the pages, in a script of the layout:

```astro [src/layouts/Layout.astro]
<script>
  import { vfm } from '../vue'

  document.addEventListener('astro:before-swap', () => vfm.closeAll())
</script>
```

Astro runs a script once, and not again for the next page. Let the ones that listen to a button do that on [`astro:page-load`](https://docs.astro.build/en/guides/view-transitions/#astropage-load).
