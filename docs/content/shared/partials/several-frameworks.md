A page can hold modals of several frameworks: islands, micro frontends, or an app that moves from one framework to another a piece at a time. They get along without any setup, because every package of Final Modal keeps what belongs to the page in one place.

## What they share

- **One order.** The modal that opened last is on top, whatever opened it. `Esc` closes the topmost one, and only its overlay shows.
- **One focus.** A modal gives the focus back to the button that opened it, also when that is in a modal of another framework.
- **One lock.** The page scrolls again when the last modal has closed.

This also holds for two copies of one package, for two versions of it, for `vue-final-modal` from 5.1 next to `@final-modal/vue`, and for the native dialogs of every package.

## What each one keeps

- **Its ids.** `modalId` belongs to one app. To open a modal of another one, send an event, or use what your apps share already.
- **Closing all.** `closeAll()` closes the modals of its own app.
- **The web components are one app,** whoever puts them into the page: their ids have to differ, and `closeAll()` of `@final-modal/web` closes all of them.
<!-- except angular web -->
- **Its container.** A `<ModalsContainer>` only renders what its own framework opens from code.
<!-- /except -->

## One stylesheet

The packages for Vue, React, Svelte, Solid and Angular have the same stylesheet: import it once for the page. The one of the web components is different, so a page that has them too imports both.
