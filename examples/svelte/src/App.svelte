<script lang="ts">
  import type { Component } from 'svelte'
  import { ModalsContainer } from '@final-modal/svelte'
  import { basics } from './basics'
  import { examples } from './examples'

  const demos = import.meta.glob<{ default: Component }>(['./use-cases/*/Demo.svelte', './basics/*/Demo.svelte'])
  const slug = new URLSearchParams(location.search).get('example')
  const load = Object.entries(demos).find(([path]) => path.endsWith(`/${slug}/Demo.svelte`))?.[1]
</script>

{#if load}
  {#await load() then { default: Demo }}
    <Demo />
  {/await}
{:else}
  <main class="index">
    <h1>Final Modal for Svelte</h1>
    <ul>
      {#each [...examples, ...basics] as { slug, title, description } (slug)}
        <li>
          <a href="?example={slug}">
            <strong>{title}</strong>
            <span class="muted">{description}</span>
          </a>
        </li>
      {/each}
    </ul>
  </main>
{/if}
<ModalsContainer />
