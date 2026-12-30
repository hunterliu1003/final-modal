<script lang="ts">
  import { artImage } from '../../art'
  import { about, facts, firstLists, link, work } from './demo'
  import ResponsiveModal from './ResponsiveModal.svelte'
  import SaveWork from './SaveWork.svelte'
  import ShareWork from './ShareWork.svelte'
  import WorkStory from './WorkStory.svelte'
  import './demo.css'

  let sharing = $state(false)
  let saving = $state(false)
  let reading = $state(false)

  let lists = $state(firstLists())
  const saved = $derived(lists.some(({ works }) => works.includes(work.slug)))

  const shared = { title: work.title, url: link }
  const canShare = navigator.canShare?.(shared)

  function share() {
    /** Closing the sheet of the system without sharing rejects. */
    navigator.share(shared).catch(() => {})
  }
</script>

<div class="artwork">
  <header class="artwork__bar">
    <span class="artwork__name">Atrium</span>
  </header>
  <main>
    <img
      class="artwork__image"
      src={artImage(work.slug, 1400)}
      alt="A white unicorn lies in a round fence, chained to a tree, in a field of flowers"
      style:background={work.color}
    >
    <div class="artwork__text">
      <h1 class="work-title">{work.title}</h1>
      <p class="artwork__artist">{work.artist}, {work.date}</p>
      <div class="artwork__actions">
        <button type="button" class="button" onclick={() => sharing = true}>
          <i class="icon icon--share-2"></i>Share
        </button>
        <button type="button" class="button" onclick={() => saving = true}>
          <i class={['icon', saved ? 'icon--bookmark-check' : 'icon--bookmark']}></i>{saved ? 'Saved' : 'Save'}
        </button>
        <button type="button" class="button" onclick={() => reading = true}>
          <i class="icon icon--book-open"></i>The story
        </button>
      </div>
      {#each about as paragraph (paragraph)}
        <p>{paragraph}</p>
      {/each}
      <dl class="artwork__facts">
        {#each Object.entries(facts) as [name, value] (name)}
          <div>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        {/each}
      </dl>
    </div>
  </main>
</div>

<ResponsiveModal bind:open={sharing} title="Share" footer={canShare ? moreWays : undefined}>
  <ShareWork />
</ResponsiveModal>

{#snippet moreWays()}
  <button type="button" class="button" onclick={share}>
    <i class="icon icon--share-2"></i>More ways to share
  </button>
{/snippet}

<ResponsiveModal bind:open={saving} title="Save to a list" description="Find it again on your visit.">
  <SaveWork bind:lists work={work.slug} />
  {#snippet footer()}
    <button type="button" class="button button--primary" onclick={() => saving = false}>Done</button>
  {/snippet}
</ResponsiveModal>

<ResponsiveModal bind:open={reading} title="The hunt for the unicorn" description="Seven tapestries, woven around 1500">
  <WorkStory />
</ResponsiveModal>
