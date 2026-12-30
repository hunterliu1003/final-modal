# @final-modal/react

Modals and dialogs for React 18 and 19, and for Preact through `preact/compat`: focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code. You write the markup and the styles.

[Documentation](https://react.final-modal.org) · [Use cases](https://react.final-modal.org/use-cases) · [Changelog](https://github.com/hunterliu1003/final-modal/blob/master/packages/react/CHANGELOG.md)

## Install

```sh
npm install @final-modal/react@beta
```

It is in beta: please [tell us](https://github.com/hunterliu1003/final-modal/issues) what does not work.

Import the stylesheet once. It is small, and sits in the cascade layer `vfm`, so that your own styles win:

```ts
import '@final-modal/react/style.css'
```

With Tailwind CSS, declare the layer first: `@layer vfm;` above `@import "tailwindcss";`.

## Declare a modal

```tsx
import { FinalModal } from '@final-modal/react'
import { useState } from 'react'

export function EditProfile() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Edit profile</button>
      <FinalModal
        open={open}
        onOpenChange={setOpen}
        className="center"
        contentClassName="card"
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
import { FinalModal, useModal } from '@final-modal/react'

function DeleteFile({ file, onDelete }: { file: string, onDelete: () => void }) {
  return (
    <FinalModal className="center" contentClassName="card" aria-label="Delete a file">
      {({ close }) => (
        <>
          <p>{`Delete ${file}?`}</p>
          <button onClick={close}>Cancel</button>
          <button onClick={onDelete}>Delete</button>
        </>
      )}
    </FinalModal>
  )
}

export function FileMenu({ file }: { file: string }) {
  const { open, close } = useModal({
    component: DeleteFile,
    props: {
      file,
      onDelete() {
        close()
      },
    },
  })
  return <button onClick={() => open()}>Delete</button>
}
```

`FinalDialog` is the same for the native `<dialog>`.

## License

MIT
