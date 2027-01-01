import type { FinalModal } from '@final-modal/react'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

interface IslandProps {
  name: string
  /** The modal of another island that a button in this one opens. */
  next?: string
  defaultOpen?: boolean
  inPlace?: boolean
  children?: ReactNode
}

export function createIsland(Modal: typeof FinalModal) {
  return function Island({ name, next, defaultOpen = false, inPlace, children }: IslandProps) {
    const [open, setOpen] = useState(defaultOpen)

    useEffect(() => {
      const show = () => setOpen(true)
      window.addEventListener(`open ${name}`, show)
      return () => window.removeEventListener(`open ${name}`, show)
    }, [name])

    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>{`Open ${name}`}</button>
        <Modal
          open={open}
          onOpenChange={setOpen}
          appendTo={inPlace ? false : undefined}
          className="center"
          contentClassName="card"
          contentTransition="vfm-fade"
          overlayTransition="vfm-fade"
          aria-label={name}
        >
          <input aria-label="Name" />
          {next && <button type="button" onClick={() => window.dispatchEvent(new Event(`open ${next}`))}>{`Open ${next}`}</button>}
          {children}
        </Modal>
      </>
    )
  }
}
