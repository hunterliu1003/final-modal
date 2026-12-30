| `FinalModalProps` | The props of [`<FinalModal>`](/api/components/final-modal), together with those of a `<div>` |
| `FinalDialogProps` | The props of [`<FinalDialog>`](/api/components/final-dialog), together with those of a `<dialog>` |
| `ModalLifecycleProps` | What both have in common: `open`, `modalId` and the events. A [component of your own](/api/functions/use-modal-lifecycle) takes them |
| `ModalChildren` | The snippet with the content of a modal, which gets a `ModalContextValue` |
| `ModalContextValue` | What [`useModalContext()`](/api/functions/use-modal-context) returns |
| `UseModalOptions`, `UseModalReturn` | What [`useModal()`](/api/functions/use-modal) takes and returns, for `<FinalModal>` or the component that you name: `UseModalReturn<typeof Sheet>` |
| `ModalComponent`, `ModalComponentProps` | A component for `useModal()`, and its props without those that `useModal()` sets by itself |
| `UseModalsReturn` | What [`useModals()`](/api/functions/use-modals) returns |
| `UseModalLifecycleReturn` | What [`useModalLifecycle()`](/api/functions/use-modal-lifecycle) returns |
| `SvelteTransition` | A function such as `fade` of `svelte/transition`, which `contentTransition` and `overlayTransition` also take |
