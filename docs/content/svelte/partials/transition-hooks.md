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

And they take an object, for classes with other names or an animation in JavaScript. The modal waits for the promise that a hook returns, or for `done()` when the hook takes it:

```ts
const spring: ModalTransition = {
  onEnter: el => el.animate({ scale: [0.8, 1] }, { duration: 400, easing: 'cubic-bezier(.2, 1.6, .4, 1)' }).finished,
  onLeave: el => el.animate({ opacity: [1, 0] }, { duration: 150 }).finished,
}
```
