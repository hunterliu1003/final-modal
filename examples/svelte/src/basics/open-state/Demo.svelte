<script lang="ts">
  import ConfirmModal from '../confirm-modal/ConfirmModal.svelte'

  let open = $state(false)
</script>

<main class="stage">
  <button type="button" class="button" onclick={() => open = true}>Cancel visit</button>
</main>

<ConfirmModal
  bind:open
  title="Cancel your visit?"
  text="Friday, May 14 at 11:00, two tickets."
  yes="Cancel visit"
  no="Keep visit"
  onConfirm={() => open = false}
/>
