<script lang="ts">
  import type { Command } from './commands'
  import type { Sorting } from './demo'
  import { useModal } from '@final-modal/svelte'
  import { artImage, artworks } from '../../art'
  import CommandPalette from './CommandPalette.svelte'
  import { commandsFor, shortcut, sortings, sortWorks } from './demo'
  import './demo.css'

  const works = $state(artworks)
  let sorting = $state<Sorting>('title')
  let selected = $state<string>()

  const palette = useModal({
    component: CommandPalette,
    props: { placeholder: 'Search or run a command', onRun: run },
  })

  /** It keeps the commands that it opens with: those for another work would show while it leaves. */
  const open = () => palette.open({ groups: commandsFor(selected) })

  function run({ id, label }: Command) {
    const [action, value] = id.split(':')
    const work = works.find(({ slug }) => slug === selected)
    if (action === 'select') {
      selected = value
      say(`Selected ${label}`)
    }
    else if (action === 'sort') {
      sorting = value as Sorting
      say(`Sorted by ${label.toLowerCase()}`)
    }
    else if (action === 'theme') {
      document.documentElement.dataset.theme = value
      say(`Theme: ${label.toLowerCase()}`)
    }
    else if (action === 'move') {
      work!.room = value!
      say(`Moved ${work!.title} to ${label}`)
    }
    else if (action === 'favorite') {
      say(`Added ${work!.title} to favorites`)
    }
  }

  let message = $state.raw<{ text: string }>()
  let timer: ReturnType<typeof setTimeout>

  function say(text: string) {
    message = { text }
    clearTimeout(timer)
    timer = setTimeout(() => message = undefined, 4000)
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
      event.preventDefault()
      open()
    }
  }
</script>

<svelte:window {onkeydown} />

<div class="collection">
  <header class="collection__bar">
    <span class="collection__name">Atrium</span>
    <button type="button" class="collection__search" onclick={open}>
      <i class="icon icon--search"></i>
      <span>Search the collection</span>
      <kbd class="kbd">{shortcut}</kbd>
    </button>
  </header>

  <main>
    <div class="collection__title">
      <h1>Collection</h1>
      <span class="muted">{works.length} works, by {sortings[sorting].toLowerCase()}</span>
    </div>
    <ul class="collection__works">
      {#each sortWorks(works, sorting) as work (work.slug)}
        <li>
          <button id={work.slug} type="button" class="collection__work" aria-pressed={work.slug === selected} onclick={() => selected = work.slug}>
            <img src={artImage(work.slug)} alt="" style:background={work.color}>
            <span class="work-title">{work.title}</span>
            <span>{work.artist}</span>
            <span class="muted">{work.room}</span>
          </button>
        </li>
      {/each}
    </ul>
  </main>

  <div class="collection__status" role="status">
    <!-- A new element for each: that is how the same text is said once more. -->
    {#key message}
      {#if message}
        <p class="collection__message">{message.text}</p>
      {/if}
    {/key}
  </div>
</div>
