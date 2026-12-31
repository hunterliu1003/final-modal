## When the address opens it

Set `open` from the address after each navigation, and let `onOpenChange` navigate. The modal is then in the HTML of its own address, and the back button closes it. [SvelteKit](/get-started/guide/sveltekit) has the ways to do that: a search parameter, a route, or an entry in the history without a page of its own.

## With a Content Security Policy

A policy for styles without `'unsafe-inline'` also drops the ones that a server writes into the HTML. A closed modal with `keepMounted` then shows until the page has hydrated. Keep it out until then:

```svelte
<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { onMount } from 'svelte'

  let open = $state(false)
  let hydrated = $state(false)
  onMount(() => {
    hydrated = true
  })
</script>

<FinalModal bind:open keepMounted={hydrated}>
```
