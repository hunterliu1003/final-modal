| `FinalModalProps` | The props of [`<FinalModal>`](/api/components/final-modal), together with those of a `<div>` |
| `FinalDialogProps` | The props of [`<FinalDialog>`](/api/components/final-dialog), together with those of a `<dialog>` |
| `ModalLifecycleProps` | What both have in common: `open`, `defaultOpen`, `onOpenChange`, `modalId` and the events. A [component of your own](/api/functions/use-modal-lifecycle) takes them |
| `ModalChildren` | The `children` of a modal: an element, or a function that gets a `ModalContextValue` |
| `ModalContextValue` | What [`useModalContext()`](/api/functions/use-modal-context) returns |
| `ModalContextProviderProps` | The props of `<ModalContextProvider>`, which gives the context to the content of a component of your own |
| `UseModalOptions`, `UseModalReturn` | What [`useModal()`](/api/functions/use-modal) takes and returns, for `<FinalModal>` or the component that you name: `UseModalReturn<typeof Sheet>` |
| `ModalComponent`, `ModalComponentProps` | A component for `useModal()`, and its props without those that `useModal()` sets by itself |
| `UseModalsReturn` | What [`useModals()`](/api/functions/use-modals) returns |
| `UseModalLifecycleReturn` | What [`useModalLifecycle()`](/api/functions/use-modal-lifecycle) returns |
