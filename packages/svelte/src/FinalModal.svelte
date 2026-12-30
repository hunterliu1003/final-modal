<script module lang="ts">
  import type { ModalTransition, ViewOptions } from '@final-modal/core'
  import type { Snippet } from 'svelte'
  import type { ClassValue, HTMLAttributes } from 'svelte/elements'
  import type { ModalLifecycleProps } from './lifecycle.svelte.js'
  import type { ModalChildren } from './modals.js'
  import type { SvelteTransition } from './transition.js'

  export interface FinalModalProps extends ModalLifecycleProps, ViewOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    children?: ModalChildren | undefined
    /**
     * Where to render it: an element or its selector, or `false` for where it is declared.
     * @default 'body'
     */
    appendTo?: string | Element | DocumentFragment | false | null | undefined
    /** How the content enters and leaves: a CSS transition such as `vfm-fade`, its options, or a function such as `fade` of `svelte/transition`. Without one, it does so at once. */
    contentTransition?: ModalTransition | SvelteTransition | undefined
    /** How the overlay enters and leaves. */
    overlayTransition?: ModalTransition | SvelteTransition | undefined
    /** For the box around the children. `class` goes to the root, which fills the screen. */
    contentClass?: ClassValue | undefined
    /** For the box around the children. `style` goes to the root, which fills the screen. */
    contentStyle?: string | undefined
    /** For the backdrop behind the content. */
    overlayClass?: ClassValue | undefined
    /** For the backdrop behind the content. */
    overlayStyle?: string | undefined
    /** What to swipe with `showSwipeBanner`, in place of a bar at each side of the screen. */
    swipeBanner?: Snippet | undefined
    /** A click outside the content while `clickToClose` is false. */
    onClickOutside?: (() => void) | undefined
  }
</script>

<script lang="ts">
  import type { ElementView, ModalElements } from '@final-modal/core'
  import { createModal, createTransitions, getModalView, isClipped, moveInto } from '@final-modal/core'
  import { BROWSER } from 'esm-env'
  import { untrack } from 'svelte'
  import { createAttachmentKey } from 'svelte/attachments'
  import { hearEventsIn } from './events.js'
  import { connect, entryFor, followOpen, lifecycleConfig } from './lifecycle.svelte.js'
  import { isFromServer, provideModal, readable, setParent } from './modals.js'
  import { replaceStyle } from './style.js'
  import { readTransition } from './transition.js'

  let {
    open = $bindable(),
    onOpenChange,
    modalId,
    onBeforeOpen,
    onOpened,
    onBeforeClose,
    onClosed,
    onClickOutside,
    hideOverlay,
    overlayBehavior,
    clickToClose,
    escToClose,
    background,
    focusTrap,
    lockScroll,
    reserveScrollBarGap,
    zIndexFn,
    swipeToClose,
    threshold,
    showSwipeBanner,
    preventNavigationGestures,
    appendTo,
    keepMounted,
    contentTransition,
    overlayTransition,
    contentClass,
    contentStyle,
    overlayClass,
    overlayStyle,
    swipeBanner,
    children,
    class: className,
    style,
    ...attributes
  }: FinalModalProps = $props()

  const entry = entryFor(untrack(() => open))
  const latest = () => ({
    open,
    onOpenChange(next: boolean) {
      open = next
      onOpenChange?.(next)
    },
    modalId,
    onBeforeOpen,
    onOpened,
    onBeforeClose,
    onClosed,
    hideOverlay,
    overlayBehavior,
    clickToClose,
    escToClose,
    background,
    focusTrap,
    lockScroll,
    reserveScrollBarGap,
    zIndexFn,
    swipeToClose,
    threshold,
    showSwipeBanner,
    preventNavigationGestures,
    keepMounted: keepMounted ?? entry()?.keepAlive,
  })

  const { events, ...config } = lifecycleConfig(latest, entry)
  const modal = createModal({
    ...config,
    events: { ...events, clickOutside: () => onClickOutside?.() },
    options: () => untrack(latest),
    transitions: createTransitions({
      content: readTransition(() => contentTransition),
      overlay: readTransition(() => overlayTransition),
    }),
    topLayer: root => appendTo === false && isClipped(root),
  })

  const uid = $props.id()
  const read = readable(modal)
  /** What a server rendered stays as it is until the modal has taken it over. */
  let taken = $state(!isFromServer(uid))
  const current = $derived(taken ? read() : modal.getInitial())
  const view = $derived(getModalView(current, latest()))

  connect(latest, {
    ...modal,
    mount() {
      modal.mount(!taken && current.visible)
      taken = true
    },
  })
  followOpen(entry, modal, () => open, next => open = next)

  const context = {
    close: () => void modal.toggle(false),
    get status() {
      return current.status
    },
  }
  provideModal(context)
  setParent(modal)

  const mounted = $derived(view.mounted)
  const visible = $derived(current.visible)
  const coveringDialog = $derived(current.coveringDialog)
  /** Once each time it is mounted: something else that matches later would take the modal along. */
  let target = $derived(findTarget())
  /** The page can have replaced it while a modal that stays mounted was closed. */
  $effect.pre(() => {
    if (visible && untrack(() => target?.isConnected === false))
      target = findTarget()
  })

  /** The end of the block that renders the modal, a comment: it stays where the modal is declared. */
  let end: ChildNode
  /** Spread, they run before anything in the modal does, which so finds itself where it stays. */
  const placement = {
    [createAttachmentKey()]: (root: HTMLElement) => {
      end = root.nextSibling!
      /** Svelte removes only what is still where it was created. */
      return () => root.remove()
    },
    [createAttachmentKey()]: (root: HTMLElement) => {
      if (target) {
        const place = coveringDialog ?? target
        moveInto(place, root)
        hearEventsIn(place)
      }
      else if (root.parentNode !== end.parentNode) {
        moveInto(end.parentNode!, root, end)
        /** What is around it there can clip it. */
        untrack(() => modal.mount())
      }
    },
  }

  function findTarget() {
    /** Before Svelte 5.52, a server asks as well. */
    if (!BROWSER || !mounted || appendTo === false)
      return
    if (typeof appendTo !== 'string')
      return appendTo ?? document.body
    const found = document.querySelector(appendTo)
    if (!found)
      console.warn(`[Final Modal] Nothing matches appendTo="${appendTo}": the modal is in the body instead.`)
    return found ?? document.body
  }

  function element(name: keyof ModalElements) {
    return (node: HTMLElement) => {
      modal.setElement(name, node)
      return () => modal.setElement(name, undefined)
    }
  }

  const styles = $derived({
    root: styleOf(style, view.root),
    overlay: styleOf(overlayStyle, view.overlay),
    content: styleOf(contentStyle, view.content),
  })
  /** Svelte writes only the first style of each. A later one it would write as a whole, without the size that `resize: both` gives the content. */
  const restyle = { root: follow('root'), overlay: follow('overlay'), content: follow('content') }

  function follow(name: keyof typeof styles) {
    return {
      [createAttachmentKey()]: (node: HTMLElement) => {
        let before = node.getAttribute('style') ?? ''
        /** A Content Security Policy can forbid the styles in the HTML of a server, but not those that a script sets. */
        if (!untrack(() => taken))
          node.style.cssText = before
        $effect.pre(() => {
          const after = styles[name] ?? ''
          replaceStyle(node, before, after)
          before = after
        })
      },
    }
  }

  /** As one string: a `style:` directive without a value drops what the user set for the same property. */
  function styleOf(own: string | null | undefined, { style: { zIndex, ...others } }: ElementView) {
    const properties = Object.entries({ ...others, 'z-index': zIndex }).filter(([, value]) => value !== undefined)
    return [own, ...properties.map(([name, value]) => `${name}: ${value};`)].filter(Boolean).join('; ') || undefined
  }
</script>

{#if mounted}
  <div
    role="dialog"
    aria-modal={background === 'interactive' ? undefined : true}
    {...placement}
    {...attributes}
    class={[view.root.class, className]}
    style={untrack(() => styles.root)}
    {...restyle.root}
    {@attach element('root')}
  >
    {#if !hideOverlay}
      <div
        class={[view.overlay.class, overlayClass]}
        style={untrack(() => styles.overlay)}
        {...restyle.overlay}
        aria-hidden="true"
        {@attach element('overlay')}
      ></div>
    {/if}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class={[view.content.class, contentClass]}
      style={untrack(() => styles.content)}
      {...restyle.content}
      tabindex={view.content.tabindex}
      {@attach element('content')}
    >
      {@render children?.(context)}
      {#if showSwipeBanner || preventNavigationGestures}
        <div class="vfm-swipe-banner-container" {@attach element('swipeBanner')}>
          {#if showSwipeBanner && swipeBanner}
            {@render swipeBanner()}
          {:else}
            <div class="vfm-swipe-banner-back"></div>
            <div class="vfm-swipe-banner-forward"></div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/if}
