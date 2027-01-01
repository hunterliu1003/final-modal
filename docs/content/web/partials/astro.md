## Set it up

```bash
npm install $[install]
```

The stylesheet goes into the frontmatter of the layout, so that it is there before the script, and the elements into a script:

```astro [src/layouts/Layout.astro]
---
import '@final-modal/web/style.css'
---

<html lang="en">
  <body>
    <slot />
    <script>
      import '@final-modal/web/define'
    </script>
  </body>
</html>
```

## A modal in a page

```astro [src/pages/index.astro]
---
import Layout from '../layouts/Layout.astro'
---

<Layout>
  <button command="--open" commandfor="hours">Opening hours</button>

  <final-modal id="hours" class="center" aria-labelledby="hours-title">
    <div class="card">
      <h2 id="hours-title">Opening hours</h2>
      <p>Daily from 10 to 6, on Fridays until 9.</p>
    </div>
  </final-modal>
</Layout>
```

The first element in the modal is its content, and it needs a box of its own. An island has none, so put a `<div>` around it.

## Open it from an island

An island of any framework finds the modal by its `id`, with [`modals`](/api/functions/modals):

```tsx [src/components/HoursButton.tsx]
import { modals } from '@final-modal/web'

export default function HoursButton() {
  return <button onClick={() => modals.open('hours')}>Opening hours</button>
}
```

## Open from the start

`<final-modal open={…}>` takes a condition from the frontmatter. The modal is open in the HTML then, and people can read it before a script has run.

## Page transitions

With `<ClientRouter />`, an open modal goes with its page, and the next page scrolls again. So does one of [`createModal()`](/api/functions/create-modal). To keep a modal open from one page to the next, put an element with `transition:persist` around it.

Astro runs a script once, and not again for the next page. Let the ones that listen to a button or a modal do that on [`astro:page-load`](https://docs.astro.build/en/guides/view-transitions/#astropage-load).
