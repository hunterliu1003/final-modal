<script lang="ts">
  import type { Artwork } from '#lib/art.ts'
  import { resolve } from '$app/paths'
  import { artwork } from '#lib/art.ts'
  import { neighbors, order } from '#lib/artwork-page/demo.ts'
  import { pictureUrl } from '#lib/urls.ts'
  import '#lib/artwork-page/work.css'

  const { work }: { work: Artwork } = $props()

  const previous = $derived(artwork(neighbors(work.slug).previous))
  const next = $derived(artwork(neighbors(work.slug).next))

  let article: HTMLElement
  let direction = $state<'previous' | 'next'>()
  let copied = $state('')

  let last: Artwork | undefined
  $effect.pre(() => {
    if (last) {
      direction = neighbors(last.slug).next === work.slug ? 'next' : 'previous'
      copied = ''
      article.parentElement?.scrollTo(0, 0)
    }
    last = work
  })

  async function copyLink() {
    copied = ''
    try {
      await navigator.clipboard.writeText(location.href)
      copied = 'Copied'
    }
    catch {
      copied = 'Could not copy'
    }
  }
</script>

<article
  bind:this={article}
  tabindex="-1"
  class="work"
  data-direction={direction}
  style:--color={work.color}
  style:--ratio="{work.width} / {work.height}"
>
  <p class="work__room">
    <i class="icon icon--map-pin"></i>{work.room}
  </p>
  {#key work.slug}
    <div class="work__view">
      <div class="work__wall">
        <img
          class="work__picture"
          src={pictureUrl(work.slug, 1400)}
          style:background-image="url({pictureUrl(work.slug)})"
          width={work.width}
          height={work.height}
          alt={work.title}
          fetchpriority="high"
        >
      </div>
      <div class="work__label">
        <h2 id="work-title" class="work-title">{work.title}</h2>
        <p class="work__artist">
          {work.artist}<br>
          <span class="muted">{work.date}</span>
        </p>
        <p class="work__note">{work.note}</p>
        <dl class="work__facts">
          <dt class="muted">Medium</dt>
          <dd>{work.medium}</dd>
          <dt class="muted">Size</dt>
          <dd>{work.size}</dd>
        </dl>
      </div>
    </div>
  {/key}
  <nav class="work__bar" aria-label="Works" data-sveltekit-replacestate data-sveltekit-reset="false">
    <a href={resolve(`works/${previous.slug}`)} rel="prev" class="icon-button" aria-label="Previous: {previous.title}" aria-keyshortcuts="ArrowLeft">
      <i class="icon icon--arrow-left"></i>
    </a>
    <p class="work__place muted" role="status">
      <span class="visually-hidden">{work.title},</span> {order.indexOf(work.slug) + 1} of {order.length}
    </p>
    <a href={resolve(`works/${next.slug}`)} rel="next" class="icon-button" aria-label="Next: {next.title}" aria-keyshortcuts="ArrowRight">
      <i class="icon icon--arrow-right"></i>
    </a>
    <button type="button" class="button" onclick={copyLink}>
      <i class={['icon', copied === 'Copied' ? 'icon--check' : 'icon--link']}></i>
      {copied || 'Copy link'}
    </button>
    <span class="visually-hidden" role="status">{copied}</span>
  </nav>
</article>
