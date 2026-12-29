import type { FinalModalProps } from '@final-modal/svelte'
import type { Fixture, Name, Props } from '../../../shared/fixture'
import { getContext, setContext } from 'svelte'
import { createSubscriber } from 'svelte/reactivity'

const key = Symbol('fixture')

export function provideFixture(fixture: Fixture) {
  const track = createSubscriber(fixture.subscribe)
  return setContext(key, {
    fixture,
    get state() {
      track()
      return fixture.get()
    },
  })
}

export function useFixture() {
  return getContext<ReturnType<typeof provideFixture>>(key)
}

function toCss(style: Record<string, string> | undefined) {
  return style && Object.entries(style).map(([name, value]) => `${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}: ${value}`).join('; ')
}

/** The names of Svelte for what a test sets on a modal, with its attributes and listeners. */
export function propsOf(fixture: Fixture, name: Name, props: Props): FinalModalProps {
  const { attributes, class: className, style, contentClass, contentStyle, overlayStyle, swipeBanner, modal, closedby, defaultOpen, text, ...rest } = props
  const events = fixture.events(name)
  return {
    ...rest,
    ...attributes,
    id: name,
    class: ['center', className],
    style: toCss(style),
    contentClass: ['box', contentClass],
    contentStyle: toCss(contentStyle),
    overlayStyle: toCss(overlayStyle),
    onBeforeOpen: events.beforeOpen,
    onOpened: events.opened,
    onBeforeClose: events.beforeClose,
    onClosed: events.closed,
    onClickOutside: events.clickOutside,
  }
}
