```svelte [src/lib/Sheet.svelte]
<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import { FinalModal } from '@final-modal/svelte'

  let { open = $bindable(false), ...rest }: FinalModalProps = $props()
</script>

<FinalModal bind:open contentTransition="vfm-slide-down" swipeToClose="down" {...rest} />
```
