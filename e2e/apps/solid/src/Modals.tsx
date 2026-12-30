import type { FinalModalProps, ModalLifecycleProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import type { Accessor } from 'solid-js'
import type { ContentNode, Fixture, Name, Props } from '../../../shared/fixture'
import { FinalDialog, FinalModal, ModalContextProvider, useModal, useModalLifecycle, useModals } from '@final-modal/solid'
import { dynamic } from '@solidjs/web'
import { createEffect, For, merge, onSettled, Show, untrack } from 'solid-js'
import { useFixture } from './fixture'

export function NamedModal({ name }: { name: Name }) {
  const { fixture, state } = useFixture()
  return (
    <Show when={state().mounted[name]}>
      <FinalModal {...propsOf(fixture, name, () => state().props[name])} open={state().shows[name]} onOpenChange={fixture.events(name).change} />
    </Show>
  )
}

function NamedDialog({ name }: { name: 'd' | 'e' }) {
  const { fixture, state } = useFixture()
  const events = fixture.events(name)
  const props = () => state().props[name]
  return (
    <Show when={state().mounted[name]}>
      <FinalDialog
        id={name}
        {...props().attributes}
        closedby={props().closedby}
        modalId={props().modalId}
        modal={props().modal}
        lockScroll={props().lockScroll}
        open={state().shows[name]}
        onOpenChange={events.change}
        onBeforeOpen={events.beforeOpen}
        onOpened={events.opened}
        onBeforeClose={events.beforeClose}
        onClosed={events.closed}
        onCancel={events.cancel}
        onClose={event => events.close(event.currentTarget)}
      >
        {({ close }) => <ModalContent name={name} close={close} />}
      </FinalDialog>
    </Show>
  )
}

function OwnDialog(props: ModalLifecycleProps & { children: (close: () => void) => JSX.Element }) {
  let dialog!: HTMLDialogElement
  const modal = useModalLifecycle(props, {
    open: () => dialog.showModal(),
    close: () => dialog.close(),
  })
  return (
    <dialog
      ref={dialog}
      id="l"
      onCancel={(event) => {
        event.preventDefault()
        modal.setOpen(false)
      }}
      onClose={event => event.currentTarget.open || modal.reportClosed()}
    >
      <ModalContextProvider modal={modal}>{props.children(modal.close)}</ModalContextProvider>
    </dialog>
  )
}

/** Solid takes the names that CSS has. */
function styleOf(style: Record<string, string> = {}) {
  return Object.fromEntries(Object.entries(style).map(([name, value]) => [name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`), value]))
}

function propsOf(fixture: Fixture, name: Name, props: Accessor<Props>): FinalModalProps {
  const events = fixture.events(name)
  function options() {
    const { attributes, class: _, contentClass, overlayClass, swipeBanner, modal, closedby, defaultOpen, text, ...rest } = props()
    return { ...rest, style: styleOf(rest.style), contentStyle: styleOf(rest.contentStyle), overlayStyle: styleOf(rest.overlayStyle), ...attributes }
  }
  return merge(options, {
    id: name,
    get class() {
      return ['center', props().class]
    },
    get contentClass() {
      return ['box', props().contentClass]
    },
    get overlayClass() {
      return props().overlayClass
    },
    get swipeBanner() {
      return props().swipeBanner && <div id="banner" />
    },
    onBeforeOpen: events.beforeOpen,
    onOpened: events.opened,
    onBeforeClose: events.beforeClose,
    onClosed: events.closed,
    onClickOutside: events.clickOutside,
    children: ({ close }) => <ModalContent name={name} close={close} text={props().text} />,
  } satisfies FinalModalProps)
}

export function ModalContent(props: { name: Name, close: () => void, text?: string }) {
  const { fixture } = useFixture()
  const { inside, dialogInside } = fixture.config
  return (
    <>
      <Nodes nodes={fixture.content(props.name, props.text)} close={props.close} />
      <Show when={props.name === 'a' && inside === 'b-in-a'}><NamedModal name="b" /></Show>
      <Show when={props.name === 'd' && inside === 'e-in-d'}><NamedDialog name="e" /></Show>
      <Show when={props.name === 'a' && dialogInside}><NamedDialog name="d" /></Show>
    </>
  )
}

function Nodes(props: { nodes: ContentNode[], close: () => void }) {
  return (
    <For each={props.nodes} keyed={node => node.id ?? node}>
      {node => <Node node={node()} close={props.close} />}
    </For>
  )
}

function Node(props: { node: ContentNode, close: () => void }) {
  const { tag, text, type, value, focusOnMount, onClick, onKeydown, onMousedown, children, ...attributes } = untrack(() => props.node)
  const Tag = dynamic(() => tag)
  let element!: HTMLElement
  if (focusOnMount)
    onSettled(() => element.focus())
  return (
    <Tag
      {...attributes as object}
      {...{ type: tag === 'button' && !value ? 'button' : type, [tag === 'input' ? 'prop:defaultValue' : 'value']: value }}
      ref={(el: HTMLElement) => { element = el }}
      onClick={() => onClick?.(props.close)}
      onKeyDown={(event: KeyboardEvent) => onKeydown?.(event)}
      onMouseDown={(event: MouseEvent) => onMousedown?.(event)}
    >
      {children ? <Nodes nodes={children} close={props.close} /> : text}
    </Tag>
  )
}

function useHandle(name: 'h' | 'k') {
  const { fixture, state } = useFixture()
  const events = fixture.events(name)
  const props = () => state().props[name]
  const modal = useModal({
    keepMounted: name === 'k',
    defaultOpen: untrack(props).defaultOpen,
    props: merge(propsOf(fixture, name, props), { onOpenChange: events.changeOnly }),
  })
  createEffect(modal.status, status => void events.status(status), { defer: true })
  return { ...modal, open: (as?: Name) => modal.open(as && propsOf(fixture, as, () => state().props[as])) }
}

/** Declares every modal, and creates the ones that are opened from code. */
export function PageModals() {
  const { fixture, state } = useFixture()
  const { place, inside, dialogInside } = fixture.config
  const own = fixture.events('l')
  const modals = useModals()
  const h = useHandle('h')
  const k = useHandle('k')

  onSettled(() => fixture.connect({ ...modals, opened: () => modals.opened() as string[], handles: { h, k } }))

  return (
    <>
      <Show when={!place}><NamedModal name="a" /></Show>
      <Show when={!place && inside !== 'b-in-a'}><NamedModal name="b" /></Show>
      <NamedModal name="c" />
      <Show when={!dialogInside}><NamedDialog name="d" /></Show>
      <Show when={inside !== 'e-in-d'}><NamedDialog name="e" /></Show>
      <OwnDialog
        open={state().shows.l}
        onOpenChange={own.change}
        onBeforeOpen={own.beforeOpen}
        onOpened={own.opened}
        onBeforeClose={own.beforeClose}
        onClosed={own.closed}
      >
        {close => <Nodes nodes={fixture.content('l')} close={close} />}
      </OwnDialog>
    </>
  )
}
