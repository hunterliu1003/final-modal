<script lang="ts">
  import type { ComponentProps } from 'svelte'
  import ModalPage from './ModalPage.svelte'

  const props: ComponentProps<typeof ModalPage> = $props()
</script>

<div class="box"><ModalPage {...props} /></div>
