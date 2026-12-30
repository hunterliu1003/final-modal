<script lang="ts">
  import type { ContentNode } from '../../../shared/fixture'
  import Nodes from './Nodes.svelte'

  const { nodes, close }: { nodes: ContentNode[], close: () => void } = $props()
</script>

{#each nodes as { tag, text, type, focusOnMount, onClick, onKeydown, onMousedown, children = [], ...attributes }, index (attributes.id ?? index)}
  {#if tag === 'input'}
    <input {...attributes} {type} onkeydown={onKeydown} {@attach focusOnMount && (input => input.focus())}>
  {:else if tag === 'div'}
    <!-- Before 5.57.2 hydration puts a `svelte:element` in its place again, which then has not scrolled. -->
    <div {...attributes} onmousedown={onMousedown}>{text}<Nodes nodes={children} {close} /></div>
  {:else}
    <svelte:element
      this={tag}
      {...attributes}
      type={tag === 'button' && !attributes.value ? 'button' : type}
      onclick={onClick && (() => onClick(close))}
      role={undefined}
    >
      {text}<Nodes nodes={children} {close} />
    </svelte:element>
  {/if}
{/each}
