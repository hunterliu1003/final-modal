<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import type { Name } from '../../../shared/fixture'
  import { FinalModal } from '@final-modal/svelte'
  import ModalContent from './ModalContent.svelte'

  const { name, text, banner, ...modal }: FinalModalProps & { name: Name, text?: string | undefined, banner?: boolean | undefined } = $props()
</script>

{#snippet swipeBanner()}
  <div id="banner"></div>
{/snippet}

<FinalModal {...modal} swipeBanner={banner ? swipeBanner : undefined}>
  {#snippet children({ close })}
    <ModalContent {name} {close} {text} />
  {/snippet}
</FinalModal>
