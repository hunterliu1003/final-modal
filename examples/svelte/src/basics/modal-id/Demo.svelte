<script lang="ts">
  import { useModals } from '@final-modal/svelte'
  import ConfirmModal from '../confirm-modal/ConfirmModal.svelte'
  import CancelButton from './CancelButton.svelte'

  const modals = useModals()
</script>

<main class="stage">
  <CancelButton />
</main>

<ConfirmModal
  modalId="cancel-visit"
  title="Cancel your visit?"
  text="Friday, May 14 at 11:00, two tickets."
  yes="Cancel visit"
  no="Keep visit"
  onConfirm={() => modals.close('cancel-visit')}
/>
