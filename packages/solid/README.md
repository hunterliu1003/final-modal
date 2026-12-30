# @final-modal/solid

Modals and dialogs for Solid 2: focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code. You write the markup and the styles.

[Documentation](https://solid.final-modal.org) · [Use cases](https://solid.final-modal.org/use-cases) · [Changelog](https://github.com/hunterliu1003/final-modal/blob/master/packages/solid/CHANGELOG.md)

## Install

```sh
npm install @final-modal/solid@beta
```

It is in beta: please [tell us](https://github.com/hunterliu1003/final-modal/issues) what does not work.

It needs `solid-js` and `@solidjs/web` 2. SolidStart 2 is still built on Solid 1.

Import the stylesheet once. It is small, and sits in the cascade layer `vfm`, so that your own styles win:

```ts
import '@final-modal/solid/style.css'
```

With Tailwind CSS, declare the layer first: `@layer vfm;` above `@import "tailwindcss";`.

## Declare a modal

```tsx
import { FinalModal } from '@final-modal/solid'
import { createSignal } from 'solid-js'

export function EditProfile() {
  const [open, setOpen] = createSignal(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Edit profile</button>
      <FinalModal
        open={open()}
        onOpenChange={setOpen}
        class="center"
        contentClass="card"
        aria-labelledby="edit-profile"
      >
        <h2 id="edit-profile">Edit profile</h2>
        <button onClick={() => setOpen(false)}>Done</button>
      </FinalModal>
    </>
  )
}
```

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

```tsx
import { FinalModal, useModal } from '@final-modal/solid'

function DeleteFile(props: { file: string, onDelete: () => void }) {
  return (
    <FinalModal class="center" contentClass="card" aria-label="Delete a file">
      {({ close }) => (
        <>
          <p>{`Delete ${props.file}?`}</p>
          <button onClick={close}>Cancel</button>
          <button onClick={() => props.onDelete()}>Delete</button>
        </>
      )}
    </FinalModal>
  )
}

export function FileMenu(props: { file: string }) {
  const { open, close } = useModal({
    component: DeleteFile,
    props: {
      get file() {
        return props.file
      },
      onDelete() {
        close()
      },
    },
  })
  return <button onClick={() => open()}>Delete</button>
}
```

Props that change go in as getters, as `file` does here. JSX goes in as a function: `children: () => <p>Deleted</p>`.

`FinalDialog` is the same for the native `<dialog>`.

## License

MIT
