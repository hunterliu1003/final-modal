<script lang="ts">
  import type { Artwork } from '../../art'
  import { artImage } from '../../art'
  import { count, worksIn } from './demo'
  import { depthOf, drawing, places, rooms, spotOf, viewBox, wayTo } from './plan'

  const { room, work, onChooseRoom, onChooseWork }: {
    room?: string
    work?: Artwork
    onChooseRoom: (name: string) => void
    onChooseWork: (work: Artwork) => void
  } = $props()
</script>

<div class="plan" role="group" aria-label="Floor plan" style:--focus={room ? depthOf(room) : 0}>
  <svg class="plan__drawing" {viewBox} aria-hidden="true">
    {#each Object.entries(drawing) as [part, d] (part)}
      <path class="plan__{part}" {d} />
    {/each}
  </svg>
  {#if work}
    {#key work}
      <svg class="plan__drawing plan__way" {viewBox} aria-hidden="true">
        <path pathLength="1" d={wayTo(work.slug, work.room)} />
        <path pathLength="1" d={wayTo(work.slug, work.room)} />
      </svg>
    {/key}
  {/if}
  {#each places as { name, x, y } (name)}
    <span class="plan__place" style:--x={x} style:--y={y}>{name}</span>
  {/each}
  {#each rooms as { name, x, y, width, height } (name)}
    <button
      type="button"
      class="plan__room"
      style:--x={x}
      style:--y={y}
      style:--width={width}
      style:--height={height}
      aria-label="{name}, {count(worksIn(name))}"
      aria-pressed={name === room}
      onclick={() => onChooseRoom(name)}
    >
      {name}
    </button>
    {#each worksIn(name) as spot (spot.slug)}
      <button
        type="button"
        class="plan__spot"
        style:--x={spotOf(spot.slug)[0]}
        style:--y={spotOf(spot.slug)[1]}
        aria-label="{spot.title}, {spot.artist}"
        aria-current={spot.slug === work?.slug}
        onclick={() => onChooseWork(spot)}
      >
        <img src={artImage(spot.slug)} alt="" style:background={spot.color}>
      </button>
    {/each}
  {/each}
</div>
