import type { JSX } from '@solidjs/web'
import { FinalModal } from '@final-modal/solid'
import { useNavigate, useParams } from '@solidjs/router'
import { createEffect, createMemo, createSignal, flush, onSettled } from 'solid-js'
import { artwork } from '../art'
import { Work } from './Work'
import '../artwork-page/work-modal.css'

/**
 * The list keeps its place, unless the work is out of sight there: after paging, after Forward, or when the visit started with the modal.
 * On a slow device this comes so late that the visitor may be at another work already.
 */
function showInList(link: Element) {
  const { activeElement } = document
  if (activeElement !== link && activeElement?.matches('.hanging'))
    return
  const { top, bottom } = link.getBoundingClientRect()
  if (bottom < 0 || top > innerHeight)
    window.scrollBy(0, (top + bottom - innerHeight) / 2)
}

export function WorkModal() {
  const params = useParams<{ slug?: string }>()
  const navigate = useNavigate()

  /** Told to close, the modal leaves at once and does not wait for the browser to go back: a second Esc until then would go back twice. */
  const [open, setOpen] = createSignal(() => params.slug !== undefined)
  /** The work that was open last: at `/` there is none any more, but the modal still has to leave with one. */
  const shown = createMemo<string | undefined>(last => params.slug ?? last)

  /** After a swipe back, a phone shows the list before the router knows: the modal must not leave a second time. */
  const [swiped, setSwiped] = createSignal(false)
  const transition = () => swiped() ? undefined : 'work-modal'
  onSettled(() => {
    /** Not `popstate`: when that gets here, the router has answered it, and the modal is leaving. */
    const onNavigate = ({ hasUAVisualTransition }: NavigateEvent) => setSwiped(hasUAVisualTransition)
    window.navigation?.addEventListener('navigate', onNavigate)
    return () => window.navigation?.removeEventListener('navigate', onNavigate)
  })

  /** How long the history was when the work was opened. */
  let entries = 0
  createEffect(open, (open) => {
    if (open)
      entries = history.length
  })

  /**
   * Goes back when the modal was opened from the list, so that Forward opens it again. Otherwise the list takes the place of the work,
   * also when more has happened since: a frame shares its history with the page around it, and Back would undo what was done there.
   */
  function onOpenChange() {
    setOpen(false)
    /** Or it would wait until the page of the list has loaded. */
    flush()
    /** The router does not say what comes before a page, but browsers do, since 2026 all of them. In the same document it is always the list. */
    const before = window.navigation?.entries()[navigation.currentEntry!.index - 1]
    if (before?.sameDocument && history.length === entries)
      navigation.back()
    else
      navigate(import.meta.env.BASE_URL, { replace: true, scroll: false })
  }

  /** The page works before its script does: the focus of a visitor who is in it already stays where it is. */
  function initialFocus() {
    return document.activeElement?.closest('.work-modal') ? undefined : '.work'
  }

  const linkInList = (slug?: string) => slug ? document.getElementById(slug)?.querySelector('a') : undefined
  const setReturnFocus = (previous: HTMLElement | SVGElement) => linkInList(shown()) ?? previous

  createEffect(() => params.slug ? undefined : shown(), (slug) => {
    const link = linkInList(slug)
    if (!link)
      return
    /** Not at once: on the way back, the browser puts the list where it was only after the router has answered, and Firefox still does so in the next frame. */
    let frame = requestAnimationFrame(() => frame = requestAnimationFrame(() => showInList(link)))
    return () => cancelAnimationFrame(frame)
  })

  const onKeyDown: JSX.EventHandler<HTMLElement, KeyboardEvent> = ({ key, altKey, ctrlKey, metaKey, shiftKey, currentTarget }) => {
    const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[key]
    if (rel && !altKey && !ctrlKey && !metaKey && !shiftKey)
      currentTarget.querySelector<HTMLElement>(`a[rel=${rel}]`)?.click()
  }

  return (
    <FinalModal
      open={open()}
      onOpenChange={onOpenChange}
      onOpened={() => setSwiped(false)}
      onClosed={() => setSwiped(false)}
      class="work-modal"
      overlayClass="work-modal__overlay"
      contentClass="work-modal__content"
      contentTransition={transition()}
      overlayTransition={transition()}
      focusTrap={{ initialFocus, preventScroll: true, setReturnFocus }}
      aria-labelledby="work-title"
      onKeyDown={onKeyDown}
    >
      {({ close }) => (
        <>
          <a
            href={`${import.meta.env.BASE_URL}#${shown()}`}
            class="icon-button work-modal__close"
            aria-label="Close"
            onClick={(event) => {
              event.preventDefault()
              close()
            }}
          >
            <i class="icon icon--x" />
          </a>
          <Work work={artwork(shown()!)} />
        </>
      )}
    </FinalModal>
  )
}
