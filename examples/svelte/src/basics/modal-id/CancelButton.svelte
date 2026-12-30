<script lang="ts">
  import { useModals } from '@final-modal/svelte'

  const modals = useModals()
</script>

<button type="button" class="button" onclick={() => modals.open('cancel-visit')}>Cancel visit</button>
