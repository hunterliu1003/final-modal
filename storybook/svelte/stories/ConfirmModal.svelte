<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { texts } from '../../shared/texts'

  const { onAnswer }: { onAnswer: (answer: string) => void } = $props()
</script>

<FinalModal
  class="modal"
  contentClass="card"
  contentTransition="vfm-fade"
  overlayTransition="vfm-fade"
  aria-labelledby="modal-title"
>
  <h2 id="modal-title" class="modal__title">Are you sure?</h2>
  <p class="modal__text">{texts.Confirm}</p>
  <div class="modal__buttons">
    <button type="button" class="button button--primary" onclick={() => onAnswer('yes')}>Yes</button>
    <button type="button" class="button" onclick={() => onAnswer('no')}>No</button>
  </div>
</FinalModal>
