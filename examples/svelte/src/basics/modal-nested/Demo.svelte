<script lang="ts">
  import { FinalModal, useModals } from '@final-modal/svelte'
  import ConfirmModal from '../confirm-modal/ConfirmModal.svelte'
  import './pick-a-time.css'

  let time = $state('12:00')
  let group = $state(false)
  let timesOpen = $state(false)
  let groupRateOpen = $state(false)
  const modals = useModals()

  function takeGroupRate() {
    group = true
    modals.closeAll()
  }
</script>

<main class="stage">
  <h1>Friday, May 14</h1>
  <p>You come at {time}{group ? ', with a group' : ''}.</p>
  <button type="button" class="button" onclick={() => timesOpen = true}>Change the time</button>
</main>

<FinalModal
  bind:open={timesOpen}
  class="time"
  overlayClass="time__overlay"
  contentClass="time__content"
  overlayTransition="time"
  contentTransition="time"
  aria-labelledby="time-title"
>
  <h2 id="time-title">When do you come?</h2>
  <p>The rooms are quiet until noon, and fill up after lunch.</p>
  <fieldset class="time__options" aria-labelledby="time-title">
    {#each ['10:00', '12:00', '14:00', '16:00'] as option (option)}
      <label><input bind:group={time} type="radio" name="time" value={option}>{option}</label>
    {/each}
  </fieldset>
  <div class="time__buttons">
    <button type="button" class="button" onclick={() => group ? group = false : groupRateOpen = true}>
      {group ? 'Drop the group rate' : 'Coming as a group?'}
    </button>
    <button type="button" class="button button--primary" onclick={() => timesOpen = false}>Done</button>
  </div>
</FinalModal>

<ConfirmModal
  bind:open={groupRateOpen}
  title="Group rate"
  text="From ten people on, a ticket is €14 instead of €18, and a guide shows you around."
  yes="Take the group rate"
  no="Back"
  onConfirm={takeGroupRate}
/>
