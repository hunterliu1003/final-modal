# @final-modal/web

Modals and dialogs as custom elements, for a page without a framework and for one with any: focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code. You write the markup and the styles.

[Documentation](https://web.final-modal.org) · [Use cases](https://web.final-modal.org/use-cases) · [Changelog](https://github.com/hunterliu1003/final-modal/blob/master/packages/web/CHANGELOG.md)

## Install

```sh
npm install @final-modal/web@beta
```

It is in beta: please [tell us](https://github.com/hunterliu1003/final-modal/issues) what does not work.

Import the elements and the stylesheet once:

```ts
import '@final-modal/web/define'
import '@final-modal/web/style.css'
```

Without a build step, put both into the `<head>`. The functions are on `FinalModal` then, such as `FinalModal.createModal()`:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@final-modal/web@beta/dist/style.css">
<script src="https://cdn.jsdelivr.net/npm/@final-modal/web@beta"></script>
```

The stylesheet is for the time before the script has run: it hides the modals that are closed, and shows one that is open in the HTML. It sits in the cascade layer `vfm`, so that your own styles win. With Tailwind CSS, declare the layer first: `@layer vfm;` above `@import "tailwindcss";`.

## Declare a modal

```html
<button command="--open" commandfor="edit-profile">Edit profile</button>

<final-modal id="edit-profile" class="center" aria-labelledby="edit-profile-title">
  <div class="card">
    <h2 id="edit-profile-title">Edit profile</h2>
    <label>Name <input name="name"></label>
    <button command="--close" commandfor="edit-profile">Done</button>
  </div>
</final-modal>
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

Buttons know `command` from Chrome 135, Firefox 144 and Safari 26.2 on. For older browsers, call `show()` and `close()` of the element in a click handler.

The element fills the screen, and the first element in it is the content. Options are attributes, such as `swipe-to-close="down"`, or `no-click-to-close` for one that is on by default. They are properties as well, like `open`, and events tell what the modal does:

```ts
const editProfile = document.querySelector('final-modal')!

editProfile.addEventListener('openchange', ({ detail }) => console.log(detail.open))
editProfile.show()
```

## Open one from code

```ts
import { createModal } from '@final-modal/web'

export function askToDelete(file: string, onDelete: () => void) {
  const { open, close } = createModal({
    attributes: { 'class': 'center', 'aria-label': 'Delete a file' },
    content() {
      const card = document.createElement('div')
      card.className = 'card'
      card.innerHTML = '<p></p> <button class="cancel">Cancel</button> <button class="delete">Delete</button>'

      card.querySelector('p')!.textContent = `Delete ${file}?`
      card.querySelector<HTMLElement>('.cancel')!.onclick = close
      card.querySelector<HTMLElement>('.delete')!.onclick = () => {
        onDelete()
        close()
      }
      return card
    },
  })
  return open()
}
```

`<final-dialog>` around a native `<dialog>` gives it the same events, transitions and functions.

## License

MIT
