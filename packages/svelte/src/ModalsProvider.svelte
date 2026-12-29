<!--
@component
Keeps the modals opened below it apart from those of the rest of the app, and renders them where they get the context around
it. A server also renders those that are open from the start. One that `useModal()` opens outside of a component belongs to
the page: only a `ModalsContainer` outside of every provider renders it.
-->
<script lang='ts'>
  import type { Snippet } from 'svelte'
  import { createModals } from '@final-modal/core'
  import { BROWSER } from 'esm-env'
  import { isFromServer, provideModals } from './modals.js'
  import ModalsContainer from './ModalsContainer.svelte'

  const { children }: { children?: Snippet | undefined } = $props()

  const uid = $props.id()
  provideModals({ modals: createModals({ server: !BROWSER }), hydrating: isFromServer(uid) })
</script>

{@render children?.()}
<ModalsContainer />
