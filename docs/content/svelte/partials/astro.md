## Set it up

```bash
npx astro add svelte
npm install $[install]
```

## An island with a modal

The stylesheet goes into the page. So can the text of the modal: Astro renders it, and the island gets it as its `children`.

::code-group
```astro [src/pages/index.astro]
---
import OpeningHours from '../components/OpeningHours.svelte'
import '@final-modal/svelte/style.css'
---

<OpeningHours client:load>
  <h2 id="hours">Opening hours</h2>
  <p>Daily from 10 to 6, on Fridays until 9.</p>
</OpeningHours>
```

```svelte [src/components/OpeningHours.svelte]
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { FinalModal } from '@final-modal/svelte'

  const { children: text }: { children?: Snippet } = $props()

  let open = $state(false)
</script>

<button onclick={() => open = true}>Opening hours</button>

<FinalModal bind:open class="center" contentClass="card" aria-labelledby="hours">
  {@render text?.()}
</FinalModal>
```
::

## Open it from the page

[`useModal()`](/api/functions/use-modal#outside-of-a-component) works outside of a component, so a script of the page can open its modal, and so can an island of any framework. The container goes into the page once. Import it from a file of your own: a component that comes straight from a package gets another copy of it from the dev server of Astro, and the modal would not show up.

::code-group
```astro [src/pages/index.astro]
---
import { ModalsContainer } from '../modals-container'
import '@final-modal/svelte/style.css'
---

<button data-work="Wheat Field with Cypresses">Wheat Field with Cypresses</button>
<button data-work="The Harvesters">The Harvesters</button>

<ModalsContainer client:load />

<script>
  import { workDetails } from '../work-details'

  for (const button of document.querySelectorAll<HTMLElement>('[data-work]'))
    button.addEventListener('click', () => workDetails.open({ title: button.dataset.work! }))
</script>
```

```ts [src/modals-container.ts]
export { ModalsContainer } from '@final-modal/svelte'
```

```ts [src/work-details.ts]
import { useModal } from '@final-modal/svelte'
import WorkDetails from './components/WorkDetails.svelte'

export const workDetails = useModal({ component: WorkDetails })
```

```svelte [src/components/WorkDetails.svelte]
<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'

  const { title }: { title: string } = $props()
</script>

<FinalModal class="center" contentClass="card" aria-labelledby="work-title">
  <h2 id="work-title">{title}</h2>
</FinalModal>
```
::

## Open from the start

A modal that is open from the start is in the HTML that Astro builds, and people can read it before a script has run. A modal opened from code shows once the container has loaded.

## Page transitions

With `<ClientRouter />`, the modal of an island goes with its page, and the next page scrolls again. Two kinds would outlive the page, and come back or never open again: the modals that a script opens, and the modals in an island that you keep by `transition:persist`. Close them before Astro swaps the pages, in a script of the layout:

```astro [src/layouts/Layout.astro]
<script>
  import { useModals } from '@final-modal/svelte'

  const modals = useModals()
  document.addEventListener('astro:before-swap', () => modals.closeAll())
</script>
```

Astro runs a script once, and not again for the next page. Let the ones that listen to a button do that on [`astro:page-load`](https://docs.astro.build/en/guides/view-transitions/#astropage-load).
