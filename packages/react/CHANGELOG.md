# Changelog

# [1.0.0-beta.0](https://github.com/hunterliu1003/final-modal/tree/%40final-modal%2Freact%401.0.0-beta.0) (2026-12-31)

The first version, for React 18 and 19, and for Preact through `preact/compat`. Start with the [setup](https://react.final-modal.org/get-started/guide/setup).

* `<FinalModal>`, and `<FinalDialog>` on the native `<dialog>`
* `useModal()` opens a component from code, and `createModal()` does the same outside of a component
* `useModals()` and `modals` open, close and toggle a modal by its id, close all, and list the open ones
* `useModalLifecycle()` gives a modal of your own the same events and promises
* Like every package of [Final Modal](https://final-modal.org): focus, `Esc`, modals on modals, scroll lock, swipe to close, transitions by CSS or JavaScript, and server rendering
