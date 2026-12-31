<script lang="ts">
  import type { KeyboardEventHandler } from 'svelte/elements'
  import { afterNavigate, goto, onNavigate, snapshot } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { FinalModal } from '@final-modal/svelte'
  import Work from './Work.svelte'
  import '#lib/artwork-page/work-modal.css'

  /** It closes at once, however long the list takes. A link that is pressed meanwhile opens it again, and one to the same work brings no new data. */
  let open = $derived(!!page.data.work)
  afterNavigate(() => open = !!page.data.work)

  /** The work that was open last: at `/` the page has none any more, but the modal still has to leave with one. */
  let work = $state.raw(page.data.work)
  $effect.pre(() => {
    work = page.data.work ?? work
  })

  /** After a swipe back, a phone shows the list before the router knows: the modal must not leave a second time. */
  let swiped = $state(false)
  onNavigate((navigation) => {
    swiped = navigation.type === 'popstate' && navigation.event.hasUAVisualTransition
    return () => {
      swiped = false
    }
  })
  const transition = $derived(swiped ? undefined : 'work-modal')

  /** How long the history was when the list opened the work, also after a reload. */
  let entries = 0
  afterNavigate(({ from }) => {
    if (from?.route.id === '/(collection)')
      entries = history.length
  })
  snapshot({ capture: () => entries, restore: length => entries = length })

  /**
   * Goes back when the modal was opened from the list, so that Forward opens it again. Otherwise the list takes the place of the work,
   * also when more has happened since: a frame shares its history with the page around it, and Back would undo what was done there.
   */
  function onOpenChange() {
    if (history.length === entries)
      /** `history` also counts the steps of the page around a frame, `navigation` does not. Some browsers from before 2026 have no `navigation`. */
      (window.navigation ?? history).back()
    else
      goto(resolve(''), { replace: true, reset: false })
  }

  /** The page works before its script does: the focus of a visitor who is in it already stays where it is. */
  function initialFocus() {
    return document.activeElement?.closest('.work-modal') ? undefined : '.work'
  }

  /** The list keeps its place, unless the work is out of sight there: after paging, or when the visit started with the modal. */
  function setReturnFocus(previous: HTMLElement | SVGElement) {
    const link = document.getElementById(work!.slug)?.querySelector('a')
    if (!link)
      return previous
    const { top, bottom } = link.getBoundingClientRect()
    if (bottom < 0 || top > innerHeight)
      window.scrollBy(0, (top + bottom - innerHeight) / 2)
    return link
  }

  const onkeydown: KeyboardEventHandler<HTMLElement> = ({ key, altKey, ctrlKey, metaKey, shiftKey, currentTarget }) => {
    const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[key]
    if (rel && !altKey && !ctrlKey && !metaKey && !shiftKey)
      currentTarget.querySelector<HTMLElement>(`a[rel=${rel}]`)?.click()
  }
</script>

<FinalModal
  bind:open
  class="work-modal"
  overlayClass="work-modal__overlay"
  contentClass="work-modal__content"
  contentTransition={transition}
  overlayTransition={transition}
  focusTrap={{ initialFocus, preventScroll: true, setReturnFocus }}
  aria-labelledby="work-title"
  {onOpenChange}
  {onkeydown}
>
  {#snippet children({ close })}
    {#if work}
      <a
        href={resolve(`#${work.slug}`)}
        class="icon-button work-modal__close"
        aria-label="Close"
        onclick={(event) => {
          event.preventDefault()
          close()
        }}
      >
        <i class="icon icon--x"></i>
      </a>
      <Work {work} />
    {/if}
  {/snippet}
</FinalModal>
