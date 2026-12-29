A page can hold modals of several frameworks: islands, micro frontends, or an app that moves from one framework to another a piece at a time. They get along without any setup, because every package of Final Modal keeps what belongs to the page in one place.

## What they share

- **One order.** The modal that opened last is on top, whatever opened it. `Esc` closes the topmost one, and only its overlay shows.
- **One focus.** A modal gives the focus back to the button that opened it, also when that is in a modal of another framework.
- **One lock.** The page scrolls again when the last modal has closed.

This also holds for two copies of one package, for two versions of it, for `vue-final-modal` from 5.1 next to `@final-modal/vue`, and for the native dialogs of every package.

## What each one keeps

- **Its ids.** `modalId` belongs to one app. To open a modal of another one, send an event, or use what your apps share already.
- **Closing all.** `closeAll()` closes the modals of its own app.
- **Its container.** `<ModalsContainer>` renders the modals opened from code in its own framework.

## One stylesheet

The stylesheet is the same in every package. Import it once for the page.
