'use client'

import type { KeyboardEvent } from 'react'
import { FinalModal } from '@final-modal/react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { artwork } from '@/art'
import { Work } from './Work'
import '@/artwork-page/work-modal.css'

function linkInList(slug?: string) {
  return slug ? document.getElementById(slug)?.querySelector('a') : undefined
}

/**
 * The list keeps its place, unless the work is out of sight there: after paging, after Forward, or when the visit started with the modal.
 * On a slow device this comes so late that the visitor may be at another work already.
 */
function showInList(slug?: string) {
  const link = linkInList(slug)
  const { activeElement } = document
  if (!link || (activeElement !== link && activeElement?.matches('.hanging')))
    return
  const { top, bottom } = link.getBoundingClientRect()
  if (bottom < 0 || top > innerHeight)
    window.scrollBy(0, (top + bottom - innerHeight) / 2)
}

export function WorkModal() {
  const router = useRouter()
  const { slug } = useParams<{ slug?: string }>()

  /** The work that was open last: at `/` there is none any more, but the modal still has to leave with one. */
  const [shown, setShown] = useState(slug)
  if (slug && slug !== shown)
    setShown(slug)

  /** Told to close, the modal leaves at once: it waits neither for the browser to go back, nor for the list from the server. */
  const [isLeaving, startLeaving] = useTransition()
  const open = slug !== undefined && !isLeaving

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
  function onOpenChange() {
    /**
     * Next does not know what comes before a page, but browsers do, since 2026 all of them.
     * In the same document that is the list, or a work that was left for the next one before the list had come from the server.
     */
    const before = window.navigation?.entries()[navigation.currentEntry!.index - 1]
    startLeaving(before?.sameDocument && !before.url!.includes('/works/') && history.length === entries.current
      ? goBack
      : () => router.replace('/', { scroll: false }))
  }

  /** Should the browser not go back after all, the modal is open again. */
  async function goBack() {
    await navigation.back().committed?.catch(() => {})
    /** By the next frame the router has heard of it, and its own transition belongs to this one. By the one after that, the browser has put the list where it was. */
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    showInList(shown)
  }

  /** The page works before its script does: the focus of a visitor who is in it already stays where it is. */
  function initialFocus() {
    return document.activeElement?.closest('.work-modal') ? undefined : '.work'
  }

  function setReturnFocus(previous: HTMLElement | SVGElement) {
    return linkInList(shown) ?? previous
  }

  useEffect(() => {
    if (open)
      return
    /** Not at once: when the visitor goes back with the browser, that puts the list where it was only after the router has answered, and Firefox still does so in the next frame. */
    let frame = requestAnimationFrame(() => frame = requestAnimationFrame(() => showInList(shown)))
    return () => cancelAnimationFrame(frame)
  }, [open, shown])

  function onKeyDown({ key, altKey, ctrlKey, metaKey, shiftKey, currentTarget }: KeyboardEvent) {
    const rel = key === 'ArrowLeft' ? 'prev' : key === 'ArrowRight' && 'next'
    if (rel && !(altKey || ctrlKey || metaKey || shiftKey))
      currentTarget.querySelector<HTMLElement>(`a[rel=${rel}]`)?.click()
  }

  return (
    <FinalModal
      open={open}
      onOpenChange={onOpenChange}
      onOpened={() => setSwiped(false)}
      onClosed={() => setSwiped(false)}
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
