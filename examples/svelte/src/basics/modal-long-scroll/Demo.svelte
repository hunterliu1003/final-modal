<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { rules } from './rules'
  import './visitor-rules.css'

  let open = $state(false)
</script>

<main class="stage">
  <h1>Before you come</h1>
  <p>Ten short rules keep the art safe, and the rooms pleasant.</p>
  <button type="button" class="button" onclick={() => open = true}>Visitor rules</button>
  <img class="rules__picture" src="art/harvesters-1400.webp" alt="">
</main>

<FinalModal
  bind:open
  class="rules"
  overlayClass="rules__overlay"
  contentClass="rules__content"
  overlayTransition="rules"
  contentTransition="rules"
  focusTrap={{ initialFocus: '.rules__text' }}
  aria-labelledby="rules-title"
>
  <div class="rules__header">
    <h2 id="rules-title">Visitor rules</h2>
    <button type="button" class="icon-button" aria-label="Close" onclick={() => open = false}>
      <i class="icon icon--x"></i>
    </button>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (it has the focus, so the arrow keys scroll it) -->
  <div class="rules__text" tabindex="0" role="region" aria-labelledby="rules-title">
    <ol>
      {#each rules as { title, text } (title)}
        <li>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      {/each}
    </ol>
  </div>
  <div class="rules__footer">
    <button type="button" class="button button--primary" onclick={() => open = false}>Got it</button>
  </div>
</FinalModal>
