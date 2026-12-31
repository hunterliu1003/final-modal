<script lang="ts">
  import type { Artwork } from '#lib/art.ts'
  import type { LayoutProps } from './$types'
  import { resolve } from '$app/paths'
  import { artwork } from '#lib/art.ts'
  import { order, walk } from '#lib/artwork-page/demo.ts'
  import { pictureUrl } from '#lib/urls.ts'
  import WorkModal from './WorkModal.svelte'
  import '#lib/artwork-page/demo.css'

  const { children }: LayoutProps = $props()

  const wings = walk.map(({ works, ...wing }) => ({ ...wing, works: works.map(artwork) }))

  /** The files have 640 and 1400 pixels at their longer side. */
  function sources({ slug, width, height }: Artwork) {
    const small = Math.round(640 * width / Math.max(width, height))
    return `${pictureUrl(slug)} ${small}w, ${pictureUrl(slug, 1400)} ${width}w`
  }
</script>

<div class="collection">
  <header class="collection__name">Atrium</header>
  <!-- The list keeps its place while the modal opens and closes over it. -->
  <main data-sveltekit-reset="false">
    <div class="collection__title">
      <h1>The collection</h1>
      <p>Paintings, prints, a tapestry and one small blue hippopotamus. Open a work to stand in front of it, or send its link to someone who should.</p>
    </div>
    {#each wings as { wing, text, works } (wing)}
      <section class="wing">
        <header>
          <h2>{wing}</h2>
          <p class="muted">{text}</p>
        </header>
        <ul class="wing__works">
          {#each works as work (work.slug)}
            <li id={work.slug}>
              <a href={resolve(`works/${work.slug}`)} class="hanging">
                <img
                  srcset={sources(work)}
                  sizes="auto, (min-width: 48rem) 60vw, 90vw"
                  src={pictureUrl(work.slug)}
                  width={work.width}
                  height={work.height}
                  style:background={work.color}
                  loading={work.slug === order[0] ? 'eager' : 'lazy'}
                  alt=""
                >
                <span class="work-title">{work.title}</span>
                <span class="muted">{work.artist}, {work.date}</span>
              </a>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </main>
  <footer class="collection__credit muted">
    Atrium is made up, its works are not. They belong to The Metropolitan Museum of Art, which shares these pictures under CC0.
  </footer>
</div>

<WorkModal />
{@render children()}
