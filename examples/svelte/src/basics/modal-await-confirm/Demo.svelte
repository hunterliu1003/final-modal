<script lang="ts">
  import { useConfirm } from './useConfirm'
  import './your-list.css'

  const works = [
    { title: 'Irises', artist: 'Vincent van Gogh', image: 'art/irises-640.webp' },
    { title: 'The Dance Class', artist: 'Edgar Degas', image: 'art/dance-class-640.webp' },
    { title: 'The Harvesters', artist: 'Pieter Bruegel the Elder', image: 'art/harvesters-640.webp' },
  ]
  let list = $state.raw(works)
  let status = $state('What you want to see on Friday')
  let heading: HTMLHeadingElement | null
  const confirm = useConfirm()

  /** The button that was pressed is gone after this, so the focus moves to the heading. */
  function change(next: typeof works, news: string) {
    list = next
    status = news
    heading?.focus()
  }

  async function remove(title: string) {
    if (await confirm({
      title: `Remove ${title}?`,
      text: 'You can put it back at any time.',
      yes: 'Remove',
      no: 'Keep it',
      danger: true,
    })) {
      change(list.filter(work => work.title !== title), `${title} is off your list.`)
    }
    else {
      status = 'Your list stays as it is.'
    }
  }
</script>

<main class="stage">
  <h1 bind:this={heading} tabindex="-1">Your list</h1>
  <p role="status">{status}</p>
  <ul class="your-list">
    {#each list as { title, artist, image } (title)}
      <li>
        <img src={image} alt="">
        <div>
          <div class="work-title">{title}</div>
          <div class="muted">{artist}</div>
        </div>
        <button type="button" class="icon-button" aria-label="Remove {title}" onclick={() => remove(title)}>
          <i class="icon icon--trash-2"></i>
        </button>
      </li>
    {/each}
  </ul>
  {#if list.length < works.length}
    <button type="button" class="button" onclick={() => change(works, 'Everything is back on your list.')}>Put everything back</button>
  {/if}
</main>
