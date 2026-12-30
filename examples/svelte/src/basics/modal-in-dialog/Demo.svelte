<script lang="ts">
  import { FinalDialog } from '@final-modal/svelte'
  import ConfirmModal from '../confirm-modal/ConfirmModal.svelte'
  import './tour-dialog.css'

  const tour = [
    { title: 'The Unicorn Rests in a Garden', room: 'West Wing 1' },
    { title: 'Under the Wave off Kanagawa', room: 'East Wing 2' },
    { title: 'Wheat Field with Cypresses', room: 'North Hall 1' },
  ]

  let stops = $state.raw(tour)
  let open = $state(false)
  let asking = $state(false)

  function removeAll() {
    stops = []
    asking = false
  }
</script>

<main class="stage">
  <h1>Your tour</h1>
  <p>{stops.length} stops</p>
  <button type="button" class="button" onclick={() => open = true}>See the stops</button>
</main>

<FinalDialog bind:open class="tour-dialog" aria-labelledby="tour-title">
  <!-- svelte-ignore a11y_autofocus (it takes the focus, or the browser would scroll to the first button) -->
  <h2 id="tour-title" tabindex="-1" autofocus>Your tour</h2>
  {#if stops.length}
    <ol>
      {#each stops as { title, room } (title)}
        <li>
          <span class="work-title">{title}</span>
          <span class="muted">{room}</span>
        </li>
      {/each}
    </ol>
  {:else}
    <p class="muted">No stops yet.</p>
  {/if}
  <div class="tour-dialog__buttons">
    <button type="button" class="button" onclick={() => stops.length ? asking = true : stops = tour}>
      {stops.length ? 'Remove all stops' : 'Put them back'}
    </button>
    <button type="button" class="button button--primary" onclick={() => open = false}>Done</button>
  </div>
</FinalDialog>

<ConfirmModal
  bind:open={asking}
  title="Remove all stops?"
  text="You start again with an empty tour."
  yes="Remove all"
  no="Keep them"
  danger
  onConfirm={removeAll}
/>
