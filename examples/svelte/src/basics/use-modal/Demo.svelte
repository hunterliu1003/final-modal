<script lang="ts">
  import { useModal } from '@final-modal/svelte'
  import ConfirmModal from '../confirm-modal/ConfirmModal.svelte'

  const modal = useModal({
    component: ConfirmModal,
    props: {
      title: 'Cancel your visit?',
      text: 'Friday, May 14 at 11:00, two tickets.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      onConfirm: () => modal.close(),
    },
  })
</script>

<main class="stage">
  <button type="button" class="button" onclick={() => modal.open()}>Cancel visit</button>
</main>
