<script lang="ts">
  import { useModal } from '@final-modal/svelte'
  import ConfirmModal from './ConfirmModal.svelte'

  let cancelled = $state(false)

  const modal = useModal({
    component: ConfirmModal,
    props: {
      title: 'Cancel your visit?',
      text: 'Friday, May 14 at 11:00, two tickets. You get your money back.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      danger: true,
      onConfirm() {
        cancelled = true
        modal.close()
      },
    },
  })
</script>

<main class="stage">
  <h1>Your visit</h1>
  <p role="status">{cancelled ? 'It is cancelled. Your money is on its way.' : 'Friday, May 14 at 11:00, two tickets'}</p>
  <!-- One button, so that the focus has somewhere to come back to. -->
  <button type="button" class="button" onclick={() => cancelled ? cancelled = false : modal.open()}>
    {cancelled ? 'Book it again' : 'Cancel visit'}
  </button>
</main>
