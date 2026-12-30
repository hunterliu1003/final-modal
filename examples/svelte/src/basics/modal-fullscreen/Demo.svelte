<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { work } from './wall-text'
  import './wall-text.css'

  let open = $state(false)
</script>

<main class="stage">
  <h1 class="work-title">{work.title}</h1>
  <p>{work.label}</p>
  <button type="button" class="button" onclick={() => open = true}>Read the wall text</button>
</main>

<FinalModal
  bind:open
  contentClass="wall-text"
  contentTransition="wall-text"
  hideOverlay
  aria-labelledby="wall-text-title"
>
  <img src={work.image} alt={work.alt}>
  <div class="wall-text__text">
    <h2 id="wall-text-title" class="work-title">{work.title}</h2>
    <p class="muted">{work.label}</p>
    {#each work.text as paragraph (paragraph)}
      <p>{paragraph}</p>
    {/each}
  </div>
  <button type="button" class="icon-button" aria-label="Close" onclick={() => open = false}>
    <i class="icon icon--x"></i>
  </button>
</FinalModal>
