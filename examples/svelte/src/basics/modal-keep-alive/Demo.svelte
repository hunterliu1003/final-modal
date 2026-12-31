<script lang="ts">
  import { useModal } from '@final-modal/svelte'
  import { onDestroy } from 'svelte'
  import NoteModal from './NoteModal.svelte'

  let sent = $state(false)

  const modal = useModal({
    component: NoteModal,
    keepMounted: true,
    props: {
      async onSend() {
        sent = true
        /** Opened again before it was gone, it stays. */
        if (await modal.close() === 'closed')
          modal.destroy()
      },
    },
  })

  /** Kept mounted, the modal does not go away with this component. */
  onDestroy(modal.destroy)
</script>

<main class="stage">
  <h1>How was your visit?</h1>
  <p role="status">{sent ? 'Thank you. We read every note.' : 'Your note goes to the people who hang the art.'}</p>
  <button type="button" class="button button--primary" onclick={() => modal.open()}>Write a note</button>
</main>
