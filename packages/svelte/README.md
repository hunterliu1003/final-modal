# @final-modal/svelte

Modals and dialogs for Svelte 5: focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code. You write the markup and the styles.

[Documentation](https://svelte.final-modal.org) · [Use cases](https://svelte.final-modal.org/use-cases) · [Changelog](https://github.com/hunterliu1003/final-modal/blob/master/packages/svelte/CHANGELOG.md)

## Install

```sh
npm install @final-modal/svelte@beta
```

It is in beta: please [tell us](https://github.com/hunterliu1003/final-modal/issues) what does not work.

Import the stylesheet once, in `src/routes/+layout.svelte` or `src/main.ts`. It is small, and sits in the cascade layer `vfm`, so that your own styles win:

```ts
import '@final-modal/svelte/style.css'
```

With Tailwind CSS, declare the layer first: `@layer vfm;` above `@import "tailwindcss";`.

## Declare a modal

```svelte
<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'

  let open = $state(false)
</script>

<button onclick={() => open = true}>Edit profile</button>

<FinalModal bind:open class="center" contentClass="card" aria-labelledby="edit-profile">
  <h2 id="edit-profile">Edit profile</h2>
  <button onclick={() => open = false}>Done</button>
</FinalModal>
```

The styles of a component do not reach the elements of another one, so these classes belong in a global stylesheet:

```css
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
```

## Open one from code

Put `<ModalsContainer />` once at the root of the app. It renders the modals that `useModal()` opens:

```svelte
<!-- DeleteFile.svelte -->
<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'

  const { file, onDelete }: { file: string, onDelete: () => void } = $props()
</script>

<FinalModal class="center" contentClass="card" aria-label="Delete a file">
  {#snippet children({ close })}
    <p>Delete {file}?</p>
    <button onclick={close}>Cancel</button>
    <button onclick={onDelete}>Delete</button>
  {/snippet}
</FinalModal>
```

```svelte
<!-- FileMenu.svelte -->
<script lang="ts">
  import { useModal } from '@final-modal/svelte'
  import DeleteFile from './DeleteFile.svelte'

  const { file }: { file: string } = $props()

  const modal = useModal({
    component: DeleteFile,
    props: () => ({
      file,
      onDelete() {
        modal.close()
      },
    }),
  })
</script>

<button onclick={() => modal.open()}>Delete</button>
```

`FinalDialog` is the same for the native `<dialog>`.

## License

MIT
