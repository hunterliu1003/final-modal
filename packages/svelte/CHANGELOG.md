# Changelog

# [1.0.0-beta.0](https://github.com/hunterliu1003/final-modal/tree/%40final-modal%2Fsvelte%401.0.0-beta.0) (2026-12-31)

The first version, for Svelte 5. Start with the [setup](https://svelte.final-modal.org/get-started/guide/setup).

* `<FinalModal bind:open>`, and `<FinalDialog>` on the native `<dialog>`
* `useModal()` opens a component from code, inside a component and outside of one
* `useModals()` opens, closes and toggles a modal by its id, closes all, and lists the open ones
* `useModalLifecycle()` gives a modal of your own the same events and promises
* The functions of `svelte/transition` work as the transition of a modal
* Like every package of [Final Modal](https://final-modal.org): focus, `Esc`, modals on modals, scroll lock, swipe to close, transitions by CSS or JavaScript, and server rendering
