import { useState } from 'react'

interface NumberFieldProps {
  label: string
  /** In centimeters. */
  value: number
  onEnter: (value: number) => void
}

export function NumberField({ label, value, onEnter }: NumberFieldProps) {
  /** What is typed, until it is entered or taken back. */
  const [typed, setTyped] = useState<string>()

  /** The browser tells of a change with Enter, on leaving the field, and at each step of the arrow keys. React does so with every digit. */
  function listen(input: HTMLInputElement) {
    function enter() {
      setTyped(undefined)
      if (input.value)
        onEnter(Math.round(input.valueAsNumber))
    }
    input.addEventListener('change', enter)
    return () => input.removeEventListener('change', enter)
  }

  return (
    <label className="field">
      <span>{label}</span>
      <input
        ref={listen}
        type="number"
        value={typed ?? value}
        onChange={event => setTyped(event.target.value)}
        onBlur={() => setTyped(undefined)}
        onKeyDown={event => event.key === 'Escape' && setTyped(undefined)}
      />
      <span>cm</span>
    </label>
  )
}
