<script lang="ts">
  import type { StoppableEvent } from '@final-modal/svelte'
  import type { ComponentProps } from 'svelte'
  import { refused } from '../../shared/texts'
  import ModalPage from './ModalPage.svelte'

  const { onBeforeOpen, onBeforeClose, ...props }: ComponentProps<typeof ModalPage> = $props()

  /** It opens at once the first time. */
  let left = $state(0)

  function refuse(event: StoppableEvent) {
    if (left > 0)
      event.stop()
    left = left > 0 ? left - 1 : 3
  }
</script>

<ModalPage
  {...props}
  status={refused(left)}
  onBeforeOpen={(event) => {
    refuse(event)
    onBeforeOpen?.(event)
  }}
  onBeforeClose={(event) => {
    refuse(event)
    onBeforeClose?.(event)
  }}
/>
