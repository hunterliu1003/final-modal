<!--
@component
Around the content of a modal of your own, for `useModalContext()`. Without it, a `useModal()` that opens your modal opens
those inside it as well.
-->
<script lang='ts'>
  import type { ModalChildren, ModalContextValue } from './modals.js'
  import { provideModal } from './modals.js'

  const { modal, children }: { modal: ModalContextValue, children?: ModalChildren | undefined } = $props()

  const context = {
    close: () => modal.close(),
    get status() {
      return modal.status
    },
  }
  provideModal(context)
</script>

{@render children?.(context)}
