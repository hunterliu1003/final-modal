# Changelog

# [1.0.0-beta.0](https://github.com/hunterliu1003/final-modal/tree/%40final-modal%2Fangular%401.0.0-beta.0) (2026-12-31)

The first version, for Angular 22, with or without zone.js. Start with the [setup](https://angular.final-modal.org/get-started/guide/setup).

* `<final-modal [(open)]>`, and `<final-dialog>` on the native `<dialog>`
* `injectModal()` opens a component from code, in a component or a service
* `inject(FinalModals)` opens, closes and toggles a modal by its id, closes all, and lists the open ones
* `injectModalLifecycle()` gives a modal of your own the same events and promises
* `provideFinalModals()` keeps the modals of a part of the app to itself
* `*finalModalContent` creates the content only when the modal opens
* Like every package of [Final Modal](https://final-modal.org): focus, `Esc`, modals on modals, scroll lock, swipe to close, transitions by CSS or JavaScript, and server rendering
