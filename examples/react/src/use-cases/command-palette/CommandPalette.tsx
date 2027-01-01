import type { Command, CommandGroup } from './commands'
import { FinalModal } from '@final-modal/react'
import { useRef } from 'react'
import { CommandList } from './CommandList'
import './command-palette.css'

interface CommandPaletteProps {
  groups: CommandGroup[]
  placeholder: string
  onRun: (command: Command) => void
}

export function CommandPalette({ groups, placeholder, onRun }: CommandPaletteProps) {
  const goesTo = useRef<string>(undefined)

  /** Only what a command goes to is brought into view: when the focus comes back, the page stays where it is. */
  function setReturnFocus(previous: HTMLElement | SVGElement) {
    const goal = goesTo.current && document.getElementById(goesTo.current)
    if (!goal)
      return previous
    goal.scrollIntoView({ block: 'nearest' })
    return goal
  }

  return (
    <FinalModal
      className="palette"
      overlayClassName="palette__overlay"
      contentClassName="palette__content"
      contentTransition="palette"
      focusTrap={{ initialFocus: 'input', preventScroll: true, setReturnFocus }}
      aria-label="Command palette"
      onBeforeOpen={() => {
        goesTo.current = undefined
      }}
    >
      {({ close }) => (
        <CommandList
          groups={groups}
          placeholder={placeholder}
          onRun={(command) => {
            goesTo.current = command.goesTo
            onRun(command)
            close()
          }}
        />
      )}
    </FinalModal>
  )
}
