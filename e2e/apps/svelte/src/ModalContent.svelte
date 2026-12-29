<script lang='ts'>
  import type { Name } from '../../../shared/fixture'
  import { useFixture } from './fixture'
  import NamedDialog from './NamedDialog.svelte'
  import NamedModal from './NamedModal.svelte'
  import Nodes from './Nodes.svelte'

  const { name, close, text }: { name: Name, close: () => void, text?: string | undefined } = $props()

  const { fixture } = useFixture()
  const { inside, dialogInside } = fixture.config
</script>

<Nodes nodes={fixture.content(name, text)} {close} />
{#if name === 'a' && inside}
  <NamedModal name='b' />
{/if}
{#if name === 'a' && dialogInside}
  <NamedDialog name='d' />
{/if}
