<script lang="ts">
  import type { FinalModalProps } from '@final-modal/svelte'
  import type { Command, CommandGroup } from './commands'
  import { FinalModal } from '@final-modal/svelte'
  import CommandList from './CommandList.svelte'
  import './command-palette.css'

  let { open = $bindable(), groups, placeholder, onRun, ...props }: FinalModalProps & {
    groups: CommandGroup[]
    placeholder: string
    onRun: (command: Command) => void
  } = $props()

  /** Where the command leads that has just run, until the focus is there. */
  let goesTo: string | undefined

  /** Only what a command goes to is brought into view: when the focus comes back, the page stays where it is. */
  function setReturnFocus(previous: HTMLElement | SVGElement) {
    const goal = goesTo && document.getElementById(goesTo)
    goesTo = undefined
    if (!goal)
      return previous
    goal.scrollIntoView({ block: 'nearest' })
    return goal
  }
</script>

<FinalModal
  {...props}
  bind:open
  class="palette"
  overlayClass="palette__overlay"
  contentClass="palette__content"
  contentTransition="palette"
  focusTrap={{ initialFocus: 'input', preventScroll: true, setReturnFocus }}
  aria-label="Command palette"
>
  {#snippet children({ close })}
    <CommandList
      {groups}
      {placeholder}
      onRun={(command) => {
        goesTo = command.goesTo
        onRun(command)
        close()
      }}
    />
  {/snippet}
</FinalModal>
