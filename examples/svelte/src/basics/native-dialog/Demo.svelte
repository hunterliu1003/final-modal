<script lang="ts">
  import { FinalDialog } from '@final-modal/svelte'
  import { hours } from './hours'
  import './hours-dialog.css'

  let open = $state(false)
  let remind = $state(false)

  function onclose({ currentTarget: dialog }: { currentTarget: HTMLDialogElement }) {
    if (dialog.returnValue)
      remind = dialog.returnValue === 'yes'
    /** The browser keeps it, also when Esc closes the dialog the next time. */
    dialog.returnValue = ''
  }
</script>

<main class="stage">
  <h1>Come and see us</h1>
  <p role="status">{remind ? 'We remind you 30 minutes before we close.' : 'We are open six days a week.'}</p>
  <button type="button" class="button" onclick={() => open = true}>Opening hours</button>
</main>

<FinalDialog bind:open class="hours-dialog" closedby="any" aria-labelledby="hours-title" {onclose}>
  <!-- svelte-ignore a11y_autofocus (it takes the focus, or the browser would scroll to the first button) -->
  <h2 id="hours-title" tabindex="-1" autofocus>Opening hours</h2>
  <dl>
    {#each hours as { days, open: times } (days)}
      <div>
        <dt>{days}</dt>
        <dd>{times}</dd>
      </div>
    {/each}
  </dl>
  <form method="dialog">
    <p>Shall we remind you before we close?</p>
    <div class="hours-dialog__buttons">
      <button class="button" value="no">No, thanks</button>
      <button class="button button--primary" value="yes">Remind me</button>
    </div>
  </form>
</FinalDialog>
