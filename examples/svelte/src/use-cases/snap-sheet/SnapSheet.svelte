<script lang="ts">
  import type { FinalModalProps, TransitionOptions } from '@final-modal/svelte'
  import type { Snippet } from 'svelte'
  import type { SheetPosition, SheetStop } from './sheet'
  import { FinalModal } from '@final-modal/svelte'
  import { untrack } from 'svelte'
  import { createSheet } from './sheet'
  import './snap-sheet.css'

  let { open = $bindable(), stop = $bindable(), stops, onMove, header, children, ...props }: FinalModalProps & {
    open: boolean
    /** The place of the current stop in `stops`. */
    stop: number
    /** From the lowest to the highest one. */
    stops: SheetStop[]
    /** In every frame in which it moves. */
    onMove: (position: SheetPosition) => void
    header: Snippet
    children: Snippet
  } = $props()

  /** The sheet takes over from the page while it is all the way up, unless there is room beside it. */
  let covers = $state(false)
  /** Keeps the Tab key inside. A drag to the top moves no focus, and the page decides where it goes after closing. */
  const trap = { initialFocus: false, returnFocusOnDeactivate: false } as const

  let top: HTMLElement
  let sheet: ReturnType<typeof createSheet>

  function slide(list: HTMLElement) {
    untrack(() => {
      sheet = createSheet({
        panel: list.parentElement!,
        header: top,
        list,
        stops,
        move(position) {
          covers = position.cover >= 1
          onMove(position)
        },
        settle: next => stop = next,
        close: () => open = false,
      })
      /** One that a server has rendered open does not enter. */
      sheet.open(stop, () => {})
    })
    $effect(() => sheet.moveTo(stop))
    return sheet.destroy
  }

  const transition: TransitionOptions = {
    onEnter: (_, done) => sheet.open(stop, done),
    onLeave: (_, done) => sheet.close(done),
  }

  function go(next: number) {
    stop = Math.min(Math.max(next, 0), stops.length - 1)
  }

  const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }

  function onkeydown(event: KeyboardEvent) {
    const step = steps[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey)
      return
    event.preventDefault()
    go(stop + step)
  }

  /** What the keyboard has reached has to show. */
  function onfocusin({ target }: FocusEvent) {
    if ((target as Element).matches(':focus-visible'))
      go(Math.max(stop, 1))
  }
</script>

<FinalModal
  {...props}
  bind:open
  contentClass="sheet__panel"
  contentTransition={transition}
  background={covers ? 'non-interactive' : 'interactive'}
  clickToClose={false}
  focusTrap={covers && trap}
  lockScroll={false}
  hideOverlay
  onClickOutside={() => go(stop - 1)}
>
  <div bind:this={top} class="sheet__header">
    <button
      type="button"
      class="sheet__handle"
      role="slider"
      aria-label="Height"
      aria-orientation="vertical"
      aria-valuemin="0"
      aria-valuemax={stops.length - 1}
      aria-valuenow={stop}
      aria-valuetext={stops[stop]!.label}
      onclick={() => stop = (stop + 1) % stops.length}
      {onkeydown}
    ></button>
    {@render header()}
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (the arrow keys scroll it) -->
  <div class="sheet__list" tabindex="0" {onfocusin} {@attach slide}>
    {@render children()}
  </div>
</FinalModal>
