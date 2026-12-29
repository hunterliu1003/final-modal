<script lang='ts'>
  import type { ModalChildren, ModalLifecycleProps } from '@final-modal/svelte'
  import { useModalLifecycle } from '@final-modal/svelte'

  const { children, ...props }: ModalLifecycleProps & { children: ModalChildren } = $props()

  let dialog: HTMLDialogElement
  const modal = useModalLifecycle(() => props, {
    open: () => dialog.showModal(),
    close: () => dialog.close(),
  })
</script>

<dialog
  bind:this={dialog}
  id='l'
  oncancel={(event) => {
    event.preventDefault()
    modal.setOpen(false)
  }}
  onclose={event => event.currentTarget.open || modal.reportClosed()}
>
  {@render children(modal)}
</dialog>
