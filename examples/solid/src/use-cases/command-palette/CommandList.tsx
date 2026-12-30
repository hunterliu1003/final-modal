import type { Command, CommandGroup } from './commands'
import { createEffect, createMemo, createSignal, createUniqueId, For, onSettled, Show } from 'solid-js'
import { autoHeight } from '../../lib/auto-height'
import { search } from './commands'

interface CommandListProps {
  groups: CommandGroup[]
  placeholder: string
  onRun: (command: Command) => void
}

export function CommandList(props: CommandListProps) {
  const id = createUniqueId()
  let input!: HTMLInputElement
  let content!: HTMLDivElement
  let list!: HTMLDivElement
  onSettled(() => {
    input.focus()
    return autoHeight(content.parentElement!, content)
  })

  /** The commands whose children are shown, from the outermost to the innermost. */
  const [path, setPath] = createSignal<Command[]>([])
  const parent = () => path().at(-1)
  const [direction, setDirection] = createSignal<'forward' | 'back'>('forward')
  const [query, setQuery] = createSignal('')
  const found = createMemo(() => search(parent()?.children ?? props.groups, query()))
  const commands = createMemo(() => found().flatMap(group => group.commands))
  const idOf = (command: Command) => `${id}-${commands().indexOf(command)}`

  /** The first one again, as soon as others are found. */
  const [active, setActive] = createSignal(() => commands().at(0))
  createEffect(commands, () => {
    list.scrollTop = 0
  })

  function move(step: number) {
    const next = commands().at((commands().indexOf(active()!) + step) % commands().length)!
    setActive(next)
    document.getElementById(idOf(next))?.scrollIntoView({ block: 'nearest' })
  }

  function point({ movementX, movementY }: MouseEvent, command: Command) {
    /** In WebKit it also comes, without any movement, for what the list scrolls under the mouse. */
    if (movementX || movementY)
      setActive(command)
  }

  function choose(command: Command) {
    if (!command.children) {
      props.onRun(command)
      return
    }
    setPath(path => [...path, command])
    setDirection('forward')
    setQuery('')
  }

  function back() {
    setPath(path => path.slice(0, -1))
    setDirection('back')
    setQuery('')
    input.focus()
  }

  function onKeyDown(event: KeyboardEvent) {
    /** The keys of an input method: in Safari, the one that ends the word comes after the composition, and only its code tells. */
    if (event.isComposing || event.keyCode === 229)
      return
    if (event.key === 'ArrowDown' && active())
      move(1)
    else if (event.key === 'ArrowUp' && active())
      move(-1)
    /** A key held down for a little too long is not for what it has just opened. */
    else if (event.repeat)
      return
    else if (event.key === 'Enter' && active())
      choose(active()!)
    else if (parent() && (event.key === 'Escape' || (event.key === 'Backspace' && !query())))
      back()
    else
      return
    event.preventDefault()
    /** Esc leaves a submenu before it closes the modal. */
    event.stopPropagation()
  }

  return (
    <>
      <div class="palette__search">
        <Show when={parent()} fallback={<i class="icon icon--search" />}>
          {parent => (
            <button type="button" class="palette__path" aria-label={`Back from ${parent().label}`} onClick={back}>
              <i class="icon icon--chevron-left" />
              {parent().label}
            </button>
          )}
        </Show>
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={id}
          aria-activedescendant={active() && idOf(active()!)}
          aria-label={props.placeholder}
          placeholder={parent() ? 'Search' : props.placeholder}
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="go"
          value={query()}
          onInput={event => setQuery(event.currentTarget.value)}
          onKeyDown={onKeyDown}
        />
      </div>

      {/** The mouse does not take the focus from the search field. */}
      <div class="palette__results" onMouseDown={event => event.preventDefault()}>
        <div ref={content}>
          {/** Always true, and `keyed` makes a new list for each path, which slides in. */}
          <Show when={path()} keyed>
            <div ref={list} id={id} class="palette__list" role="listbox" aria-label="Commands" data-direction={direction()}>
              <For each={found()} keyed={false}>
                {group => (
                  <div role="group" aria-label={group().label}>
                    <div class="palette__label" aria-hidden="true">{group().label}</div>
                    <For each={group().commands}>
                      {command => (
                        <div
                          id={idOf(command)}
                          class="palette__command"
                          role="option"
                          aria-selected={command === active() ? 'true' : 'false'}
                          onMouseMove={event => point(event, command)}
                          onClick={() => choose(command)}
                        >
                          <Show when={command.image} fallback={<i class={['icon', `icon--${command.icon}`]} />}>
                            <img src={command.image} alt="" />
                          </Show>
                          <span class="palette__name">{command.label}</span>
                          <Show when={command.hint}>
                            <span class="palette__hint">{command.hint}</span>
                          </Show>
                          <Show when={command.children}>
                            <i class="icon icon--chevron-right" />
                          </Show>
                        </div>
                      )}
                    </For>
                  </div>
                )}
              </For>
            </div>
          </Show>
          <Show when={!commands().length}>
            <div class="palette__empty">{`Nothing matches “${query()}”`}</div>
          </Show>
        </div>
      </div>

      <div class="palette__keys" aria-hidden="true">
        <span>
          <kbd class="kbd">↑</kbd>
          <kbd class="kbd">↓</kbd>
          to move
        </span>
        <span>
          <kbd class="kbd">↵</kbd>
          to run
        </span>
        <span>
          <kbd class="kbd">esc</kbd>
          {parent() ? 'to go back' : 'to close'}
        </span>
      </div>
      <span class="visually-hidden" role="status">{commands().length === 1 ? '1 result' : `${commands().length} results`}</span>
    </>
  )
}
