<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import '#lib/artwork-page/demo.css'

  const [title, text] = $derived(page.status === 404
    ? ['Nothing hangs here', 'There is no work at this address. Maybe a piece of the link got lost, or the work is on loan.']
    : ['Something fell off the wall', 'We are picking it up. Please try again in a moment.'])
</script>

<svelte:head>
  <title>{title} · Atrium</title>
</svelte:head>

<div class="collection">
  <header class="collection__name">Atrium</header>
  <main class="nothing">
    <div class="nothing__place"></div>
    <div>
      <h1>{title}</h1>
      <p>{text}</p>
      <a href={resolve('')} class="button">
        <i class="icon icon--arrow-left"></i>
        Back to the collection
      </a>
    </div>
  </main>
</div>
