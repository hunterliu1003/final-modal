<script lang='ts'>
  import type { Name } from '../../../shared/fixture'
  import { FinalModal } from '@final-modal/svelte'
  import { untrack } from 'svelte'
  import { propsOf, useFixture } from './fixture'
  import ModalContent from './ModalContent.svelte'

  const { name }: { name: Name } = $props()

  const page = useFixture()
  const { fixture } = page
  const events = fixture.events(untrack(() => name))
  const options = $derived(page.state.props[name])
</script>

{#snippet banner()}
  <div id='banner'></div>
{/snippet}

{#if page.state.mounted[name]}
  <FinalModal
    {...propsOf(fixture, name, options)}
    bind:open={() => page.state.shows[name], open => events.change(!!open)}
    swipeBanner={options.swipeBanner ? banner : undefined}
  >
    {#snippet children({ close })}
      <ModalContent {name} {close} text={options.text} />
    {/snippet}
  </FinalModal>
{/if}
