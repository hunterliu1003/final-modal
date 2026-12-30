<script lang="ts">
  import type { ContentNode } from '../../../shared/fixture'
  import Nodes from './Nodes.svelte'

  const { nodes, close }: { nodes: ContentNode[], close: () => void } = $props()
</script>

{#each nodes as { tag, text, type, focusOnMount, onClick, onKeydown, onMousedown, children, ...attributes }, index (attributes.id ?? index)}
  {#if tag === 'input'}
    <input {...attributes} {type} onkeydown={onKeydown} {@attach focusOnMount && (input => input.focus())}>
  {:else}
    <svelte:element
      this={tag}
      {...attributes}
      type={tag === 'button' && !attributes.value ? 'button' : type}
      onclick={onClick && (() => onClick(close))}
      onmousedown={onMousedown}
      role={undefined}
    >
      {text}
      {#if children}
        <Nodes nodes={children} {close} />
      {/if}
    </svelte:element>
  {/if}
{/each}
