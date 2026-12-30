<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { periods, places, works } from './works'
  import './filter-sheet.css'

  let open = $state(false)
  let period = $state('')
  let place = $state('')

  const found = $derived.by(() => {
    const { length } = works.filter(work => (!period || work.period === period) && (!place || work.place === place))
    return length === 1 ? '1 work' : `${length} works`
  })
</script>

<main class="stage">
  <h1>{found}</h1>
  <p>{period || 'Any time'}, {place || 'anywhere'}</p>
  <button type="button" class="button" onclick={() => open = true}>
    <i class="icon icon--filter"></i>Filter
  </button>
</main>

<FinalModal
  bind:open
  class="filter"
  overlayClass="filter__overlay"
  contentClass="filter__content"
  overlayTransition="filter"
  contentTransition="filter"
  swipeToClose="down"
  aria-labelledby="filter-title"
>
  <div class="filter__handle"></div>
  <h2 id="filter-title">Filter</h2>
  <div class="filter__options">
    <fieldset>
      <legend>Period</legend>
      <div>
        {#each ['', ...periods] as option (option)}
          <label><input bind:group={period} type="radio" name="period" value={option}>{option || 'Any time'}</label>
        {/each}
      </div>
    </fieldset>
    <fieldset>
      <legend>Place</legend>
      <div>
        {#each ['', ...places] as option (option)}
          <label><input bind:group={place} type="radio" name="place" value={option}>{option || 'Anywhere'}</label>
        {/each}
      </div>
    </fieldset>
  </div>
  <button type="button" class="button button--primary" onclick={() => open = false}>Show {found}</button>
</FinalModal>
