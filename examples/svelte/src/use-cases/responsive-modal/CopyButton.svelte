<script lang="ts">
  import type { ClassValue } from 'svelte/elements'
  import { copyText } from './copy'

  const { text, label, class: className }: { text: string, label: string, class?: ClassValue } = $props()

  let copied = $state(false)
  let timer: ReturnType<typeof setTimeout>

  async function copy() {
    copied = await copyText(text)
    clearTimeout(timer)
    timer = setTimeout(() => copied = false, 2000)
  }
</script>

<button type="button" class={['button copy', className]} data-copied={copied || undefined} onclick={copy}>
  <span><i class="icon icon--copy"></i>{label}</span>
  <span><i class="icon icon--check"></i>Copied</span>
</button>
<span class="visually-hidden" role="status">{copied ? 'Copied' : ''}</span>
