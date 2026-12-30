<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import type { Name } from '../../../shared/fixture'
  import { FinalModal } from '@final-modal/svelte'
  import ModalContent from './ModalContent.svelte'

  let { open = $bindable(), name, ...modal }: FinalModalProps & { name: Name } = $props()
</script>

<FinalModal bind:open {...modal}>
  <ModalContent {name} close={() => open = false} />
</FinalModal>
