<script lang="ts">
  import type { Artwork } from '../../art'
  import type { SheetPosition } from './sheet'
  import { onMount, tick } from 'svelte'
  import { collection, describe, focusOn, stops } from './demo'
  import FloorPlan from './FloorPlan.svelte'
  import SnapSheet from './SnapSheet.svelte'
  import WorkDetails from './WorkDetails.svelte'
  import WorkList from './WorkList.svelte'
  import './demo.css'

  let page: HTMLElement
  let heading: HTMLElement
  let opener = $state<HTMLElement>()

  let open = $state(true)
  let stop = $state(0)
  /** A server does not know how wide the screen is. */
  onMount(() => {
    stop = matchMedia('(min-width: 48rem)').matches ? 1 : 0
  })

  let position = $state.raw<SheetPosition>({ height: 0, cover: 0 })
  /** On a phone the highest stop leaves nothing of the plan to use. */
  const covered = $derived(position.cover >= 1)

  let room = $state<string>()
  let work = $state.raw<Artwork>()
  const shown = $derived(describe(room, work))

  /** The focus goes along with what the sheet shows, unless it is on the plan. */
  async function change(update: () => void) {
    const left = work
    update()
    await tick()
    if (page.contains(document.activeElement))
      return
    const row = left && document.getElementById(`work-${left.slug}`)
    if (opener)
      focusOn(opener)
    else if (row)
      focusOn(row)
    else if (document.activeElement === document.body)
      focusOn(heading)
  }

  /** Next to as much of the plan as it needs. */
  function showSheet() {
    open = true
    stop = 1
  }

  function showRoom(name: string) {
    change(() => {
      room = name === room && !work ? undefined : name
      work = undefined
      showSheet()
    })
  }

  function showWork(next: Artwork) {
    change(() => {
      work = next
      /** The list to go back to has it, too. */
      if (room)
        room = next.room
      if (!open || covered || stop === 0)
        showSheet()
    })
  }

  function back() {
    change(() => {
      if (work)
        work = undefined
      else if (room)
        room = undefined
      else
        open = false
    })
  }
</script>

<div class="museum">
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc goes a step back, as it does in the sheet) -->
  <main
    bind:this={page}
    class="museum__page"
    style:--sheet="{position.height}px"
    style:--cover={position.cover}
    inert={open && covered}
    onkeydown={event => event.key === 'Escape' && open && back()}
  >
    <header class="museum__bar">
      <span class="museum__name">Atrium</span>
      <h1>Ground floor</h1>
    </header>
    <FloorPlan room={work?.room ?? room} {work} onChooseRoom={showRoom} onChooseWork={showWork} />
    {#if !open}
      <button bind:this={opener} type="button" class="button button--primary museum__open" onclick={() => change(showSheet)}>
        <i class="icon icon--list"></i>Show the works
      </button>
    {/if}
  </main>

  <SnapSheet
    bind:open={() => open, next => change(() => open = next)}
    bind:stop
    {stops}
    aria-label="Works"
    escToClose={false}
    onkeydown={event => event.key === 'Escape' && back()}
    onMove={next => position = next}
  >
    {#snippet header()}
      <div class="works__header">
        <div aria-live="polite">
          <h2 bind:this={heading} tabindex="-1" class={work && 'work-title'}>{shown.title}</h2>
          <p class="muted">{shown.line}</p>
        </div>
        <button type="button" class="icon-button" aria-label={shown.back} onclick={back}>
          <i class="icon icon--x"></i>
        </button>
      </div>
    {/snippet}

    {#if work}
      {#key work}
        <WorkDetails {work} />
      {/key}
    {:else}
      <WorkList groups={collection.filter(group => !room || group.room === room)} onChoose={showWork} />
    {/if}
  </SnapSheet>
</div>
