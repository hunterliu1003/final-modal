<script lang="ts">
  import { thumbnail, works } from './demo'
  import ImageViewer from './ImageViewer.svelte'
  import './demo.css'

  let open = $state(false)
  let index = $state(0)

  function show(next: number) {
    index = next
    open = true
  }
</script>

<main class="room">
  <header class="room__text">
    <p class="room__museum">Atrium</p>
    <h1>Weather</h1>
    <p class="room__intro">Wind over Suruga, rain on Shin-Ōhashi Bridge, the heat of a harvest, and a few rooms to wait it out.</p>
  </header>
  <ul class="room__wall">
    {#each works as work, i (work.slug)}
      <li style:--ratio={work.width / work.height}>
        <button id={work.slug} type="button" onclick={() => show(i)}>
          <img src={work.small} alt={work.title} width={work.width} height={work.height} style:background={work.color} draggable="false">
        </button>
      </li>
    {/each}
  </ul>
</main>

<ImageViewer bind:open bind:index images={works} {thumbnail}>
  {#snippet caption(work)}
    <h2 class="work-title label__title">{work.title}</h2>
    <p class="label__artist"><b>{work.artist}</b>, <span>{work.date}</span></p>
    <p class="label__about">{work.medium}<br>{work.size}</p>
    <p class="label__note">{work.note}</p>
  {/snippet}
</ImageViewer>
