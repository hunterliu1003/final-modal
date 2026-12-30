<script lang="ts">
  import type { Artwork } from '../../art'
  import { artImage } from '../../art'
  import { rooms } from './plan'

  const { work }: { work: Artwork } = $props()
  const { through } = $derived(rooms.find(({ name }) => name === work.room)!)

  /** However far the list was scrolled. */
  function showTop(details: HTMLElement) {
    details.parentElement!.scrollTop = 0
  }
</script>

<article class="details" {@attach showTop}>
  <img
    src={artImage(work.slug, 1400)}
    alt={work.title}
    width={work.width}
    height={work.height}
    style:background="{work.color} center / cover url({artImage(work.slug)})"
  >
  <p>{work.note}</p>
  <dl>
    <div>
      <dt>Medium</dt>
      <dd>{work.medium}</dd>
    </div>
    <div>
      <dt>Size</dt>
      <dd>{work.size}</dd>
    </div>
    <div>
      <dt>Route</dt>
      <dd>{['Entrance', ...through, work.room].join(', ')}</dd>
    </div>
  </dl>
</article>
