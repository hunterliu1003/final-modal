'use client'

import type { KeyboardEvent } from 'react'
import { FinalModal } from '@final-modal/react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { artwork } from '@/art'
import { Work } from './Work'
import '@/artwork-page/work-modal.css'

export function WorkModal() {
  const router = useRouter()
  const { slug } = useParams<{ slug?: string }>()

  /** The work that was open last: at `/` there is none any more, but the modal still has to leave with one. */
  const [shown, setShown] = useState(slug)
  /** The work that was told to close: the modal leaves at once, and does not wait for the router. */
  const [closing, setClosing] = useState<string>()
  if (slug && slug !== shown)
    setShown(slug)
  if (!slug && closing)
    setClosing(undefined)

  const open = slug !== undefined && slug !== closing

  /** After a swipe back, a phone shows the list before the router knows: the modal must not leave a second time. */
  const [swiped, setSwiped] = useState(false)
  const transition = swiped ? undefined : 'work-modal'
  useEffect(() => {
    const onPopstate = ({ hasUAVisualTransition }: PopStateEvent) => setSwiped(hasUAVisualTransition)
    window.addEventListener('popstate', onPopstate)
    return () => window.removeEventListener('popstate', onPopstate)
  }, [])

  /** How long the history was when the work was opened. */
  const entries = useRef(0)
  useEffect(() => {
    if (open)
      entries.current = history.length
  }, [open])

  /**
   * Goes back when the modal was opened from the list, so that Forward opens it again. Otherwise the list takes the place of the work,
   * also when more has happened since: a frame shares its history with the page around it, and Back would undo what was done there.
   */
  function showList() {
    setClosing(slug)
    /** Next does not know what comes before a page, but browsers do, since 2026 all of them. In the same document it is always the list. */
    const before = window.navigation?.entries()[navigation.currentEntry!.index - 1]
    if (before?.sameDocument && history.length === entries.current)
      router.back()
    else
      router.replace('/', { scroll: false })
  }

  /** Should Back have led elsewhere after all: while the address names the work, it could not be opened again. */
  function onClosed() {
    setSwiped(false)
    if (slug)
      router.replace('/', { scroll: false })
  }

  /** The page works before its script does: the focus of a visitor who is in it already stays where it is. */
  function initialFocus() {
    return document.activeElement?.closest('.work-modal') ? undefined : '.work'
  }

  /** The list keeps its place, unless the work is out of sight there: after paging, or when the visit started with the modal. */
  function setReturnFocus(previous: HTMLElement | SVGElement) {
    const link = document.getElementById(shown!)?.querySelector('a')
    if (!link)
      return previous
    const { top, bottom } = link.getBoundingClientRect()
    if (bottom < 0 || top > innerHeight)
      window.scrollBy(0, (top + bottom - innerHeight) / 2)
    return link
  }

  function onKeyDown({ key, altKey, ctrlKey, metaKey, shiftKey, currentTarget }: KeyboardEvent) {
    const rel = key === 'ArrowLeft' ? 'prev' : key === 'ArrowRight' && 'next'
    if (rel && !(altKey || ctrlKey || metaKey || shiftKey))
      currentTarget.querySelector<HTMLElement>(`a[rel=${rel}]`)?.click()
  }

  return (
    <FinalModal
      open={open}
      onOpenChange={showList}
      onOpened={() => setSwiped(false)}
      onClosed={onClosed}
      className="work-modal"
      overlayClassName="work-modal__overlay"
      contentClassName="work-modal__content"
      contentTransition={transition}
      overlayTransition={transition}
      focusTrap={{ initialFocus, preventScroll: true, setReturnFocus }}
      aria-labelledby="work-title"
      onKeyDown={onKeyDown}
    >
      {({ close }) => (
        <>
          <Link
            href={`/#${shown}`}
            onNavigate={(event) => {
              event.preventDefault()
              close()
            }}
            className="icon-button work-modal__close"
            aria-label="Close"
          >
            <i className="icon icon--x" />
          </Link>
          <Work work={artwork(shown!)} />
        </>
      )}
    </FinalModal>
  )
}
