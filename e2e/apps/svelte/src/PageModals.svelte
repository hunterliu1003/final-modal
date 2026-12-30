<script lang="ts">
  import type { Name } from '../../../shared/fixture'
  import { useModal, useModals } from '@final-modal/svelte'
  import { onMount, tick } from 'svelte'
  import BoundModal from './BoundModal.svelte'
  import { propsOf, useFixture } from './fixture'
  import HandleModal from './HandleModal.svelte'
  import NamedDialog from './NamedDialog.svelte'
  import NamedModal from './NamedModal.svelte'
  import Nodes from './Nodes.svelte'
  import OwnDialog from './OwnDialog.svelte'

  const page = useFixture()
  const { fixture } = page
  const { place, inside, dialogInside, bindsOpen } = fixture.config
  const own = fixture.events('l')

  function handleProps(name: Name) {
    const options = page.state.props[name]
    return { ...propsOf(fixture, name, options), name, text: options.text, banner: options.swipeBanner, onOpenChange: fixture.events(name).changeOnly }
  }

  function createHandle(name: 'h' | 'k') {
    const events = fixture.events(name)
    const modal = useModal({
      component: bindsOpen ? BoundModal : HandleModal,
      keepMounted: name === 'k',
      defaultOpen: page.state.props[name].defaultOpen,
      props: () => handleProps(name),
    })
    let seen = modal.status
    $effect(() => {
      if (seen !== modal.status)
        events.status(modal.status)
      seen = modal.status
    })
    return { ...modal, open: (as?: Name) => modal.open(as && handleProps(as)), status: () => modal.status }
  }

  const handles = { h: createHandle('h'), k: createHandle('k') }
  const modals = useModals()
  onMount(() => fixture.connect({ ...modals, opened: () => modals.opened, handles, rendered: tick }))
</script>

{#if !place}
  <NamedModal name="a" />
  {#if !inside}
    <NamedModal name="b" />
  {/if}
{/if}
<NamedModal name="c" />
{#if !dialogInside}
  <NamedDialog name="d" />
{/if}
<NamedDialog name="e" />
<OwnDialog
  open={page.state.shows.l}
  onOpenChange={own.change}
  onBeforeOpen={own.beforeOpen}
  onOpened={own.opened}
  onBeforeClose={own.beforeClose}
  onClosed={own.closed}
>
  {#snippet children({ close })}
    <Nodes nodes={fixture.content('l')} {close} />
  {/snippet}
</OwnDialog>
