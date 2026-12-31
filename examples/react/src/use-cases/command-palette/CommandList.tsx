import type { KeyboardEvent } from 'react'
import type { Command, CommandGroup } from './commands'
import { useId, useRef, useState } from 'react'
import { autoHeight } from '../../lib/auto-height'
import { search } from './commands'

interface CommandListProps {
  groups: CommandGroup[]
  placeholder: string
  onRun: (command: Command) => void
}

/** Not inline: React would run a new function with every render. */
const fitResults = (content: HTMLDivElement) => autoHeight(content.parentElement!, content)

export function CommandList({ groups, placeholder, onRun }: CommandListProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)

  /** The commands whose children are shown, from the outermost to the innermost. */
  const [path, setPath] = useState<Command[]>([])
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(0)

  const parent = path.at(-1)
  const found = search(parent?.children ?? groups, query)
  const commands = found.flatMap(group => group.commands)
  /** There can be fewer of them while the palette is open. */
  const active = Math.min(picked, commands.length - 1)

  /** Each time the list becomes another one, it starts at its top. */
  function find(next: string) {
    setQuery(next)
    setPicked(0)
    list.current!.scrollTop = 0
  }

  function choose(command: Command) {
    if (!command.children) {
      onRun(command)
      return
    }
    setPath([...path, command])
    setDirection('forward')
    find('')
  }

  function back() {
    setPath(path.slice(0, -1))
    setDirection('back')
    find('')
    input.current!.focus()
  }

  function move(step: number) {
    const next = (active + step + commands.length) % commands.length
    setPicked(next)
    document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' })
  }

  function onKeyDown(event: KeyboardEvent) {
    /** The keys of an input method: in Safari, the one that ends the word comes after the composition, and only its code tells. */
    if (event.nativeEvent.isComposing || event.keyCode === 229)
      return
    if (event.key === 'ArrowDown' && commands.length)
      move(1)
    else if (event.key === 'ArrowUp' && commands.length)
      move(-1)
    /** A key held down for a little too long is not for what it has just opened. */
    else if (event.repeat)
      return
    else if (event.key === 'Enter' && commands.length)
      choose(commands[active]!)
    else if (parent && (event.key === 'Escape' || (event.key === 'Backspace' && !query)))
      back()
    else
      return
    event.preventDefault()
    /** Esc leaves a submenu before it closes the modal. */
    event.stopPropagation()
  }

  return (
    <>
      <div className="palette__search">
        {parent
          ? (
              <button type="button" className="palette__path" aria-label={`Back from ${parent.label}`} onClick={back}>
                <i className="icon icon--chevron-left" />
                {parent.label}
              </button>
            )
          : <i className="icon icon--search" />}
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={id}
          aria-activedescendant={commands.length ? `${id}-${active}` : undefined}
          aria-label={placeholder}
          placeholder={parent ? 'Search' : placeholder}
          autoComplete="off"
          autoFocus
          spellCheck="false"
          enterKeyHint="go"
          value={query}
          onChange={event => find(event.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>

      {/** The mouse does not take the focus from the search field. */}
      <div className="palette__results" onMouseDown={event => event.preventDefault()}>
        <div ref={fitResults}>
          <div ref={list} key={path.length} id={id} className="palette__list" role="listbox" aria-label="Commands" data-direction={direction}>
            {found.map((group, index) => (
              <div key={index} role="group" aria-label={group.label}>
                <div className="palette__label" aria-hidden="true">{group.label}</div>
                {group.commands.map((command) => {
                  const index = commands.indexOf(command)
                  return (
                    <div
                      key={command.id}
                      id={`${id}-${index}`}
                      className="palette__command"
                      role="option"
                      aria-selected={index === active}
                      onMouseMove={({ movementX, movementY }) => {
                        /** In WebKit it also comes, without any movement, for what the list scrolls under the mouse. */
                        if (movementX || movementY)
                          setPicked(index)
                      }}
                      onClick={() => choose(command)}
                    >
                      {command.image ? <img src={command.image} alt="" /> : <i className={`icon icon--${command.icon}`} />}
                      <span className="palette__name">{command.label}</span>
                      {command.hint && <span className="palette__hint">{command.hint}</span>}
                      {command.children && <i className="icon icon--chevron-right" />}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          {!commands.length && <div className="palette__empty">{`Nothing matches “${query}”`}</div>}
        </div>
      </div>

      <div className="palette__keys" aria-hidden="true">
        <span>
          <kbd className="kbd">↑</kbd>
          <kbd className="kbd">↓</kbd>
          to move
        </span>
        <span>
          <kbd className="kbd">↵</kbd>
          to run
        </span>
        <span>
          <kbd className="kbd">esc</kbd>
          {parent ? 'to go back' : 'to close'}
        </span>
      </div>
      <span className="visually-hidden" role="status">{commands.length === 1 ? '1 result' : `${commands.length} results`}</span>
    </>
  )
}
