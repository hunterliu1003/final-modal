<script lang="ts">
  import { FinalDialog } from '@final-modal/svelte'
  import { untrack } from 'svelte'
  import { useFixture } from './fixture'
  import ModalContent from './ModalContent.svelte'

  const { name }: { name: 'd' | 'e' } = $props()

  const page = useFixture()
  const events = page.fixture.events(untrack(() => name))
  const options = $derived(page.state.props[name])
</script>

{#if page.state.mounted[name]}
  <FinalDialog
    id={name}
    {...options.attributes}
    closedby={options.closedby}
    modalId={options.modalId}
    modal={options.modal}
    lockScroll={options.lockScroll}
    open={page.state.shows[name]}
    onOpenChange={events.change}
    onBeforeOpen={events.beforeOpen}
    onOpened={events.opened}
    onBeforeClose={events.beforeClose}
    onClosed={events.closed}
    oncancel={events.cancel}
    onclose={event => events.close(event.currentTarget)}
  >
    {#snippet children({ close })}
      <ModalContent {name} {close} />
    {/snippet}
  </FinalDialog>
{/if}
