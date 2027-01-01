# Changelog

# [1.0.0-beta.0](https://github.com/hunterliu1003/final-modal/tree/%40final-modal%2Fweb%401.0.0-beta.0) (2026-12-31)

The first version: custom elements for a page without a framework, and for every framework that has no package of its own. Start with the [setup](https://web.final-modal.org/get-started/guide/setup).

* `<final-modal>`, and `<final-dialog>` on the native `<dialog>`
* A `<button command="--open" commandfor="…">` opens one without any script
* `createModal()` opens one from code
* `modals` opens, closes and toggles a modal by its id, closes all, and lists the open ones
* `createModalLifecycle()` gives an element of your own the same events and promises
* From a CDN with one `<script>`
* Like every package of [Final Modal](https://final-modal.org): focus, `Esc`, modals on modals, scroll lock, swipe to close, transitions by CSS or JavaScript, and server rendering
