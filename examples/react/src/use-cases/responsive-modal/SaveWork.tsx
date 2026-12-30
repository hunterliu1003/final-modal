import type { SubmitEvent } from 'react'
import type { List } from './demo'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { artImage } from '../../art'

interface SaveWorkProps {
  work: string
  lists: List[]
  onListsChange: (lists: List[]) => void
}

export function SaveWork({ work, lists, onListsChange }: SaveWorkProps) {
  const [oldCount] = useState(lists.length)
  const [name, setName] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const lastCheckbox = useRef<HTMLInputElement>(null)

  function save(id: number, checked: boolean) {
    onListsChange(lists.map(list => list.id === id
      ? { ...list, works: checked ? [...list.works, work] : list.works.filter(other => other !== work) }
      : list))
  }

  function add(event: SubmitEvent) {
    event.preventDefault()
    const newName = name.trim()
    setName('')
    if (!newName) {
      input.current!.focus()
      return
    }
    flushSync(() => onListsChange([...lists, { id: lists.length, name: newName, works: [work] }]))
    /** Tells a screen reader what happened, and puts the keyboard of a phone away. */
    lastCheckbox.current!.focus()
  }

  return (
    <div className="save">
      {lists.map((list, index) => (
        <label key={list.id} className={index < oldCount ? 'save__list' : 'save__list save__list--new'}>
          <img src={artImage(list.works[0] ?? work)} alt="" />
          <span>
            {`${list.name} `}
            <span className="muted">{`${list.works.length} ${list.works.length === 1 ? 'work' : 'works'}`}</span>
          </span>
          <input
            ref={index === lists.length - 1 ? lastCheckbox : undefined}
            type="checkbox"
            className="checkbox icon--check"
            checked={list.works.includes(work)}
            onChange={event => save(list.id, event.target.checked)}
          />
        </label>
      ))}
      <form className="save__new" onSubmit={add}>
        <input
          ref={input}
          aria-label="New list"
          placeholder="New list"
          autoComplete="off"
          enterKeyHint="done"
          value={name}
          onChange={event => setName(event.target.value)}
        />
        <button type="submit" className="button">Add</button>
      </form>
    </div>
  )
}
