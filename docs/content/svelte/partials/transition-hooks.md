Both also take a function of [`svelte/transition`](https://svelte.dev/docs/svelte/svelte-transition). Wrap it to give it its parameters:

```svelte
<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { fade, fly } from 'svelte/transition'

  let open = $state(false)
</script>

<FinalModal
  bind:open
  overlayTransition={fade}
  contentTransition={node => fly(node, { y: 40, duration: 250 })}
>
```

And they take an object, for classes with other names or an animation in JavaScript. The modal waits for what a hook returns, which can be a promise or an animation of GSAP or Motion. A hook that takes `done` calls that instead:

```ts
import type { ModalTransition } from '@final-modal/svelte'

const spring: ModalTransition = {
  onEnter: el => el.animate({ scale: [0.8, 1] }, { duration: 400, easing: 'cubic-bezier(.2, 1.6, .4, 1)' }).finished,
  onLeave: el => el.animate({ opacity: [1, 0] }, { duration: 150 }).finished,
}
```

A library that draws or moves something in the content goes into an [attachment](https://svelte.dev/docs/svelte/@attach) on its element. That runs before `onEnter`, and what it returns runs once the modal has closed. `onEnter` is not called for a modal that a server has sent open, so the attachment has to show the first state itself.
