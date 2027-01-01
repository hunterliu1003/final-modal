| `FinalModalProps` | The props of [`<FinalModal>`](/api/components/final-modal), together with those of a `<div>` |
| `FinalDialogProps` | The props of [`<FinalDialog>`](/api/components/final-dialog), together with those of a `<dialog>` |
| `ModalLifecycleProps` | What both have in common: `open`, `defaultOpen`, `onOpenChange`, `modalId` and the events. A [component of your own](/api/hooks/use-modal-lifecycle) takes them |
| `ModalChildren` | The `children` of a modal: a node, or a function that gets a `ModalContextValue` |
| `ModalContextValue` | What [`useModalContext()`](/api/hooks/use-modal-context) returns |
| `UseModalOptions`, `UseModalReturn` | What [`useModal()`](/api/hooks/use-modal) takes and returns, for `<FinalModal>` or the component that you name: `UseModalReturn<typeof Sheet>` |
| `CreateModalOptions`, `CreateModalReturn` | The same for [`createModal()`](/api/hooks/create-modal) |
| `ModalComponent`, `ModalComponentProps` | A component for `useModal()`, and its props without those that `useModal()` sets by itself |
| `UseModalsReturn` | What [`useModals()`](/api/hooks/use-modals) returns, and the type of `modals` |
| `UseModalLifecycleReturn` | What [`useModalLifecycle()`](/api/hooks/use-modal-lifecycle) returns |
