<script lang="ts">
  import type { Command, CommandGroup } from './commands'
  import { onMount } from 'svelte'
  import { autoHeight } from '../../lib/auto-height'
  import { search } from './commands'

  const { groups, placeholder, onRun }: {
    groups: CommandGroup[]
    placeholder: string
    onRun: (command: Command) => void
  } = $props()

  const id = $props.id()
  let input: HTMLInputElement
  onMount(() => input.focus())

  /** The commands whose children are shown, from the outermost to the innermost. */
  let path = $state.raw<Command[]>([])
  const parent = $derived(path.at(-1))
  let direction = $state<'forward' | 'back'>('forward')
  let query = $state('')
  const found = $derived(search(parent?.children ?? groups, query))
  const commands = $derived(found.flatMap(group => group.commands))

  /** The first one again, as soon as others are found. */
  let active = $derived(commands.at(0))
  const idOf = (command: Command) => `${id}-${commands.indexOf(command)}`

  function scrollToFirst(list: HTMLElement) {
    if (commands.length)
      list.scrollTop = 0
  }

  function move(step: number) {
    active = commands[(commands.indexOf(active!) + step + commands.length) % commands.length]!
    document.getElementById(idOf(active))?.scrollIntoView({ block: 'nearest' })
  }

  function point({ movementX, movementY }: MouseEvent, command: Command) {
    /** In WebKit, `mousemove` also comes without any movement, for what the list scrolls under the mouse. */
    if (movementX || movementY)
      active = command
  }

  function choose(command: Command) {
    if (!command.children) {
      onRun(command)
      return
    }
    path = [...path, command]
    direction = 'forward'
    query = ''
  }

  function back() {
    path = path.slice(0, -1)
    direction = 'back'
    query = ''
    input.focus()
  }

  function onkeydown(event: KeyboardEvent) {
    /** The keys of an input method: in Safari, the one that ends the word comes after the composition, and only its code tells. */
    if (event.isComposing || event.keyCode === 229)
      return
    if (event.key === 'ArrowDown' && active)
      move(1)
    else if (event.key === 'ArrowUp' && active)
      move(-1)
    /** A key held down for a little too long is not for what it has just opened. */
    else if (event.repeat)
      return
    else if (event.key === 'Enter' && active)
      choose(active)
    else if (parent && (event.key === 'Escape' || (event.key === 'Backspace' && !query)))
      back()
    else
      return
    event.preventDefault()
    /** Esc leaves a submenu before it closes the modal. */
    event.stopPropagation()
  }
</script>

<div class="palette__search">
  {#if parent}
    <button type="button" class="palette__path" aria-label="Back from {parent.label}" onclick={back}>
      <i class="icon icon--chevron-left"></i>{parent.label}
    </button>
  {:else}
    <i class="icon icon--search"></i>
  {/if}
  <input
    bind:this={input}
    bind:value={query}
    type="text"
    role="combobox"
    aria-expanded="true"
    aria-autocomplete="list"
    aria-controls={id}
    aria-activedescendant={active && idOf(active)}
    aria-label={placeholder}
    placeholder={parent ? 'Search' : placeholder}
    autocomplete="off"
    spellcheck="false"
    enterkeyhint="go"
    {onkeydown}
  >
</div>

<!-- svelte-ignore a11y_no_static_element_interactions (the mouse does not take the focus from the search field) -->
<div class="palette__results" onmousedown={event => event.preventDefault()}>
  <div {@attach content => autoHeight(content.parentElement!, content)}>
    {#key parent}
      <div {id} class="palette__list" role="listbox" aria-label="Commands" data-direction={direction} {@attach scrollToFirst}>
        {#each found as group, index (index)}
          <div role="group" aria-label={group.label}>
            <div class="palette__label" aria-hidden="true">{group.label}</div>
            {#each group.commands as command (command.id)}
              <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus (the focus and the keys stay with the search field) -->
              <div
                id={idOf(command)}
                class="palette__command"
                role="option"
                aria-selected={command === active}
                onmousemove={event => point(event, command)}
                onclick={() => choose(command)}
              >
                {#if command.image}
                  <img src={command.image} alt="">
                {:else}
                  <i class="icon icon--{command.icon}"></i>
                {/if}
                <span class="palette__name">{command.label}</span>
                {#if command.hint}
                  <span class="palette__hint">{command.hint}</span>
                {/if}
                {#if command.children}
                  <i class="icon icon--chevron-right"></i>
                {/if}
              </div>
            {/each}
          </div>
        {/each}
      </div>
    {/key}
    {#if !commands.length}
      <div class="palette__empty">Nothing matches “{query}”</div>
    {/if}
  </div>
</div>

<div class="palette__keys" aria-hidden="true">
  <span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd> to move</span>
  <span><kbd class="kbd">↵</kbd> to run</span>
  <span><kbd class="kbd">esc</kbd> {parent ? 'to go back' : 'to close'}</span>
</div>
<span class="visually-hidden" role="status">{commands.length === 1 ? '1 result' : `${commands.length} results`}</span>
