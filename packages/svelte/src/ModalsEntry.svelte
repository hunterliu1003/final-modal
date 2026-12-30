<script lang="ts">
  import type { AppModalEntry } from './modals.js'
  import { untrack } from 'svelte'
  import { setEntry } from './modals.js'

  const { entry }: { entry: AppModalEntry } = $props()

  const { content } = untrack(() => entry)
  setEntry(untrack(() => entry))
</script>

<content.component {...content.props()} {...content.opened()} />
