<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { choices, initial, switches } from './options'
  import './playground.css'

  const works = ['wheat-field-with-cypresses', 'great-wave', 'harvesters']
  const names = Object.keys(choices) as (keyof typeof choices)[]

  let open = $state(false)
  let anotherOpen = $state(false)
  let options = $state({ ...initial })
</script>

<main class="stage playground">
  <div class="playground__text">
    <h1>Try the options</h1>
    <p>They are in the modal itself, so you see at once what each of them does.</p>
    <button type="button" class="button" onclick={() => open = !open}>{open ? 'Close the modal' : 'Open the modal'}</button>
  </div>
  {#each works as work (work)}
    <img src="art/{work}-1400.webp" alt="">
  {/each}
</main>

<FinalModal
  bind:open
  {...options}
  focusTrap={options.focusTrap && {}}
  class="options"
  overlayClass="options__overlay"
  contentClass="options__content"
  aria-labelledby="options-title"
>
  <h2 id="options-title">Options</h2>
  <div class="options__list">
    {#each switches as name (name)}
      <label>
        {name}
        <input bind:checked={options[name]} type="checkbox" class="checkbox icon--check">
      </label>
    {/each}
    {#each names as name (name)}
      <label>
        {name}
        <select bind:value={options[name]}>
          {#each choices[name] as value (value)}
            <option {value}>{value}</option>
          {/each}
        </select>
      </label>
    {/each}
  </div>
  <div class="options__buttons">
    <button type="button" class="button" onclick={() => options = { ...initial }}>Reset</button>
    <button type="button" class="button" onclick={() => anotherOpen = true}>Open another</button>
    <button type="button" class="button button--primary" onclick={() => open = false}>Close</button>
  </div>
  {#snippet swipeBanner()}
    <div class="options__banner">Swipe from here</div>
  {/snippet}
</FinalModal>

<FinalModal
  bind:open={anotherOpen}
  class="options"
  overlayClass="options__overlay"
  contentClass="options__content options__content--small"
  overlayTransition="vfm-fade"
  contentTransition="vfm-fade"
  aria-labelledby="another-title"
>
  <h2 id="another-title">Another modal</h2>
  <p>The one below keeps its overlay when overlayBehavior is persist.</p>
  <div class="options__buttons">
    <button type="button" class="button button--primary" onclick={() => anotherOpen = false}>Close</button>
  </div>
</FinalModal>
