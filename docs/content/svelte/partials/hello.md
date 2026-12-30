```svelte [In your markup]
<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'

  let open = $state(false)
</script>

<button onclick={() => open = true}>Opening hours</button>

<FinalModal
  bind:open
  class="center"
  contentClass="card"
  contentTransition="vfm-fade"
  overlayTransition="vfm-fade"
  aria-labelledby="hours"
>
  <h2 id="hours">Opening hours</h2>
  <p>Daily from 10 to 6, on Fridays until 9.</p>
</FinalModal>
```

```svelte [From code]
<script lang="ts">
  import { useModal } from '@final-modal/svelte'
  import ConfirmModal from './ConfirmModal.svelte'

  const { visit }: { visit: string } = $props()

  const modal = useModal({
    component: ConfirmModal,
    props: {
      title: 'Cancel your visit?',
      text: 'You get your money back.',
      yes: 'Cancel visit',
      no: 'Keep visit',
      async onConfirm() {
        await fetch(`/visits/${visit}`, { method: 'DELETE' })
        modal.close()
      },
    },
  })
</script>

<button onclick={() => modal.open()}>Cancel visit</button>
```
