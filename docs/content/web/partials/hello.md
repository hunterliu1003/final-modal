```html [In your HTML]
<button command="--open" commandfor="hours">Opening hours</button>

<final-modal
  id="hours"
  class="center"
  content-transition="vfm-fade"
  overlay-transition="vfm-fade"
  aria-labelledby="hours-title"
>
  <div class="card">
    <h2 id="hours-title">Opening hours</h2>
    <p>Daily from 10 to 6, on Fridays until 9.</p>
  </div>
</final-modal>
```

```ts [From code]
import { createModal } from '@final-modal/web'

const thanks = createModal({
  attributes: { 'class': 'center', 'aria-label': 'Visit cancelled' },
  content: '<p class="card">Your visit is cancelled. You get your money back.</p>',
  contentTransition: 'vfm-fade',
  overlayTransition: 'vfm-fade',
})

export async function cancelVisit(visit: string) {
  await fetch(`/visits/${visit}`, { method: 'DELETE' })
  await thanks.open()
}
```
