<script lang="ts">
  import type { Artwork } from '../../art'
  import { artImage } from '../../art'

  const { groups, onChoose }: {
    groups: { room: string, works: Artwork[] }[]
    onChoose: (work: Artwork) => void
  } = $props()
</script>

{#each groups as { room, works } (room)}
  <section class="works" aria-label={room}>
    {#if groups.length > 1}
      <h3 class="works__room">{room}</h3>
    {/if}
    <ul>
      {#each works as work (work.slug)}
        <li>
          <button id="work-{work.slug}" type="button" class="works__work" onclick={() => onChoose(work)}>
            <img src={artImage(work.slug)} alt="" style:background={work.color}>
            <span>
              <span class="work-title">{work.title}</span>
              <span class="muted">{work.artist}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/each}
