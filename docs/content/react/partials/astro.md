## Set it up

```bash
npx astro add react
npm install $[install]
```

## An island with a modal

The stylesheet goes into the page. So can the text of the modal: Astro renders it, and the island gets it as its `children`.

::code-group
```astro [src/pages/index.astro]
---
import OpeningHours from '../components/OpeningHours'
import '@final-modal/react/style.css'
---

<OpeningHours client:load>
  <h2 id="hours">Opening hours</h2>
  <p>Daily from 10 to 6, on Fridays until 9.</p>
</OpeningHours>
```

```tsx [src/components/OpeningHours.tsx]
import type { ReactNode } from 'react'
import { FinalModal } from '@final-modal/react'
import { useState } from 'react'

export default function OpeningHours({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Opening hours</button>
      <FinalModal
        open={open}
        onOpenChange={setOpen}
        className="center"
        contentClassName="card"
        aria-labelledby="hours"
      >
        {children}
      </FinalModal>
    </>
  )
}
```
::

## Open it from the page

[`createModal()`](/api/hooks/create-modal) is not a hook, so a script of the page can open its modal, and so can an island of any framework. The container goes into the page once. Import it from a file of your own: a component that comes straight from a package gets another copy of it from the dev server of Astro, and the modal would not show up.

::code-group
```astro [src/pages/index.astro]
---
import { ModalsContainer } from '../modals-container'
import '@final-modal/react/style.css'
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
export { ModalsContainer } from '@final-modal/react'
```

```ts [src/work-details.ts]
import { createModal } from '@final-modal/react'
import WorkDetails from './components/WorkDetails'

export const workDetails = createModal({ component: WorkDetails })
```

```tsx [src/components/WorkDetails.tsx]
import { FinalModal } from '@final-modal/react'

export default function WorkDetails({ title }: { title: string }) {
  return (
    <FinalModal className="center" contentClassName="card" aria-labelledby="work-title">
      <h2 id="work-title">{title}</h2>
    </FinalModal>
  )
}
```
::

## Open from the start

A modal that is open from the start is in the HTML that Astro builds, and people can read it before a script has run. A modal opened from code shows once the container has loaded.

## Page transitions

With `<ClientRouter />`, the modal of an island goes with its page, and the next page scrolls again. Two kinds would outlive the page, and come back or never open again: the modals of `createModal()`, and the modals in an island that you keep by `transition:persist`. Close them before Astro swaps the pages, in a script of the layout:

```astro [src/layouts/Layout.astro]
<script>
  import { modals } from '@final-modal/react'

  document.addEventListener('astro:before-swap', () => modals.closeAll())
</script>
```

Astro runs a script once, and not again for the next page. Let the ones that listen to a button do that on [`astro:page-load`](https://docs.astro.build/en/guides/view-transitions/#astropage-load).
