<script lang="ts">
  import type { Fixture } from '../../../shared/fixture'
  import { ModalsContainer } from '@final-modal/svelte'
  import { untrack } from 'svelte'
  import { provideFixture } from './fixture'
  import NamedModal from './NamedModal.svelte'
  import PageModals from './PageModals.svelte'

  const { fixture }: { fixture: Fixture } = $props()

  const page = provideFixture(untrack(() => fixture))
  const { place, inside } = page.fixture.config
  let clicks = $state(0)
</script>

<main>
  <button id="page-button" data-clicks={clicks} onclick={() => clicks++}>Page</button>
  <input id="page-input">
  <button id="open-a" onclick={() => fixture.setShow('a', true)}>Open a</button>
  <button id="open-d" onclick={() => fixture.setShow('d', true)}>Open d</button>
  <button id="open-h" onclick={() => fixture.openHandle('h')}>Open h</button>
  {#each ['scroller', 'relative'] as name (name)}
    <div id={name}>
      {#if place === name}
        <NamedModal name="a" />
        {#if !inside}
          <NamedModal name="b" />
        {/if}
      {/if}
      <div class="filler"></div>
    </div>
  {/each}
  {#if page.state.mounted.page}
    <PageModals />
  {/if}
  <div class="tall"></div>
</main>
{#if page.state.containers[0]}
  <ModalsContainer />
{/if}
{#if page.state.containers[1]}
  <ModalsContainer />
{/if}
