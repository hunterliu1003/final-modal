import type { List } from './demo'
import { flush, For, untrack } from 'solid-js'
import { artImage } from '../../art'

interface SaveWorkProps {
  work: string
  lists: List[]
  /** Into the list with this id, or out of it. */
  onSave: (id: number, checked: boolean) => void
  /** To a new list with this name. */
  onAdd: (name: string) => void
}

export function SaveWork(props: SaveWorkProps) {
  const oldCount = untrack(() => props.lists.length)

  let field!: HTMLInputElement
  let lastCheckbox!: HTMLInputElement

  function add(event: SubmitEvent) {
    event.preventDefault()
    const name = field.value.trim()
    field.value = ''
    if (!name) {
      field.focus()
      return
    }
    props.onAdd(name)
    flush()
    /** Tells a screen reader what happened, and puts the keyboard of a phone away. */
    lastCheckbox.focus()
  }

  return (
    <div class="save">
      <For each={props.lists}>
        {(list, index) => (
          <label class={['save__list', { 'save__list--new': index() >= oldCount }]}>
            <img src={artImage(list.works[0] ?? props.work)} alt="" />
            <span>
              {`${list.name} `}
              <span class="muted">{`${list.works.length} ${list.works.length === 1 ? 'work' : 'works'}`}</span>
            </span>
            <input
              ref={lastCheckbox}
              type="checkbox"
              class="checkbox icon--check"
              checked={list.works.includes(props.work)}
              onChange={event => props.onSave(list.id, event.currentTarget.checked)}
            />
          </label>
        )}
      </For>
      <form class="save__new" onSubmit={add}>
        <input ref={field} aria-label="New list" placeholder="New list" autocomplete="off" enterkeyhint="done" />
        <button type="submit" class="button">Add</button>
      </form>
    </div>
  )
}
