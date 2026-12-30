import type { FinalModalProps, ModalLifecycleProps } from '@final-modal/react'
import type { ReactNode } from 'react'
import type { ContentNode, Fixture, Name, Props } from '../../../shared/fixture'
import { FinalDialog, FinalModal, useModal, useModalLifecycle, useModals } from '@final-modal/react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { useFixture } from './fixture'

/** Right after each render: Preact has painted before it runs `useEffect`. React 18 warns about layout effects on a server. */
const useRendered = typeof document === 'undefined' ? useEffect : useLayoutEffect

export function NamedModal({ name }: { name: Name }) {
  const { fixture, state } = useFixture()
  if (!state.mounted[name])
    return null
  return <FinalModal {...propsOf(fixture, name, state.props[name])} open={state.shows[name]} onOpenChange={fixture.events(name).change} />
}

function NamedDialog({ name }: { name: 'd' | 'e' }) {
  const { fixture, state } = useFixture()
  const { modalId, modal, lockScroll, closedby, attributes } = state.props[name]
  const events = fixture.events(name)
  if (!state.mounted[name])
    return null
  return (
    <FinalDialog
      id={name}
      {...attributes}
      {...{ closedby }}
      modalId={modalId}
      modal={modal}
      lockScroll={lockScroll}
      open={state.shows[name]}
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
  )
}

function OwnDialog({ children, ...props }: ModalLifecycleProps & { children: (close: () => void) => ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const modal = useModalLifecycle(props, {
    open: () => dialog.current!.showModal(),
    close: () => dialog.current!.close(),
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
      {children(modal.close)}
    </dialog>
  )
}

function propsOf(fixture: Fixture, name: Name, props: Props): FinalModalProps {
  const { attributes, class: className, contentClass, overlayClass, swipeBanner, modal, closedby, defaultOpen, text, ...rest } = props
  const events = fixture.events(name)
  return {
    ...rest,
    ...attributes,
    id: name,
    className: ['center', className].join(' '),
    contentClassName: ['box', contentClass].join(' '),
    overlayClassName: overlayClass,
    swipeBanner: swipeBanner && <div id="banner" />,
    onBeforeOpen: events.beforeOpen,
    onOpened: events.opened,
    onBeforeClose: events.beforeClose,
    onClosed: events.closed,
    onClickOutside: events.clickOutside,
    children: ({ close }) => <ModalContent name={name} close={close} text={text} />,
  }
}

export function ModalContent({ name, close, text }: { name: Name, close: () => void, text?: string }) {
  const { fixture } = useFixture()
  const { inside, dialogInside } = fixture.config
  return (
    <>
      {renderNodes(fixture.content(name, text), close)}
      {name === 'a' && inside === 'b-in-a' && <NamedModal name="b" />}
      {name === 'd' && inside === 'e-in-d' && <NamedDialog name="e" />}
      {name === 'a' && dialogInside && <NamedDialog name="d" />}
    </>
  )
}

/** Preact only writes the attribute, which the browser no longer heeds once the page has loaded. */
function heedAutofocus(element: HTMLElement | null) {
  if (element?.autofocus)
    element.focus()
}

function renderNodes(nodes: ContentNode[], close: () => void): ReactNode {
  return nodes.map(({ tag: Tag, class: className, text, type, value, focusOnMount, onClick, onKeydown, onMousedown, children, ...attributes }, index) => (
    <Tag
      key={attributes.id ?? index}
      {...attributes as object}
      className={className}
      type={(Tag === 'button' && !value ? 'button' : type) as undefined}
      autoFocus={focusOnMount}
      ref={heedAutofocus}
      onClick={onClick && (() => onClick(close))}
      onKeyDown={onKeydown}
      onMouseDown={onMousedown}
      {...(Tag === 'input' ? { defaultValue: value } : { value, children: children ? renderNodes(children, close) : text })}
    />
  ))
}

function useHandle(name: 'h' | 'k') {
  const { fixture, state } = useFixture()
  const events = fixture.events(name)
  const { defaultOpen, ...props } = state.props[name]
  const modal = useModal({
    keepMounted: name === 'k',
    defaultOpen,
    props: { ...propsOf(fixture, name, props), onOpenChange: events.changeOnly },
  })
  const { status } = modal
  const seen = useRef(status)
  useRendered(() => {
    if (seen.current !== status)
      events.status(status)
    seen.current = status
  }, [events, status])
  const latest = useRef(modal)
  useRendered(() => {
    latest.current = modal
  })
  return {
    open: (as?: Name) => latest.current.open(as && propsOf(fixture, as, state.props[as])),
    close: () => latest.current.close(),
    destroy: () => latest.current.destroy(),
    status: () => latest.current.status,
  }
}

/** Declares every modal, and creates the ones that are opened from code. */
export function PageModals() {
  const { fixture, state } = useFixture()
  const { place, inside, dialogInside } = fixture.config
  const own = fixture.events('l')
  const modals = useModals()
  const h = useHandle('h')
  const k = useHandle('k')
  const latest = useRef(modals)

  useRendered(() => {
    latest.current = modals
  })
  useEffect(() => {
    fixture.connect({ ...modals, opened: () => latest.current.opened, handles: { h, k }, rendered: () => flushSync(() => {}) })
  })

  return (
    <>
      {!place && <NamedModal name="a" />}
      {!place && inside !== 'b-in-a' && <NamedModal name="b" />}
      <NamedModal name="c" />
      {!dialogInside && <NamedDialog name="d" />}
      {inside !== 'e-in-d' && <NamedDialog name="e" />}
      <OwnDialog
        open={state.shows.l}
        onOpenChange={own.change}
        onBeforeOpen={own.beforeOpen}
        onOpened={own.opened}
        onBeforeClose={own.beforeClose}
        onClosed={own.closed}
      >
        {close => renderNodes(fixture.content('l'), close)}
      </OwnDialog>
    </>
  )
}
