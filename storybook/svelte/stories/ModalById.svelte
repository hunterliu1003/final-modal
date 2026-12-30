<script lang="ts">
  import { FinalModal, useModals } from '@final-modal/svelte'
  import { onMount } from 'svelte'
  import { texts } from '../../shared/texts'
  import PageBehind from './PageBehind.svelte'

  const { open } = useModals()

  onMount(() => void open('greeting'))
</script>

<PageBehind onOpen={() => open('greeting')} />

<FinalModal
  modalId="greeting"
  class="modal"
  contentClass="card"
  contentTransition="vfm-fade"
  overlayTransition="vfm-fade"
  aria-labelledby="modal-title"
>
  {#snippet children({ close })}
    <h2 id="modal-title" class="modal__title">By id</h2>
    <p class="modal__text">{texts['By id']}</p>
    <div class="modal__buttons">
      <button type="button" class="button" onclick={close}>Close</button>
    </div>
  {/snippet}
</FinalModal>
