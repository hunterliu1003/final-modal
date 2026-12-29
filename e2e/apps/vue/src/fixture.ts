import type { InjectionKey, ShallowRef } from 'vue'
import type { Fixture, Name, Props, State } from '../../../shared/fixture'
import { inject } from 'vue'

export const fixtureKey: InjectionKey<{ fixture: Fixture, state: ShallowRef<State> }> = Symbol('fixture')

export function useFixture() {
  return inject(fixtureKey)!
}

/** The names of Vue for what a test sets on a modal, with its attributes and listeners. */
export function attrsOf(fixture: Fixture, name: Name, props: Props) {
  const { appendTo, keepMounted, swipeBanner, attributes, class: className, modal, closedby, defaultOpen, text, ...rest } = props
  const events = fixture.events(name)
  return {
    ...rest,
    ...attributes,
    ...(appendTo !== undefined && { teleportTo: appendTo }),
    ...(keepMounted && { displayDirective: keepMounted === 'visibility' ? 'visible' : 'show' }),
    'id': name,
    'class': ['center', className],
    'contentClass': ['box', props.contentClass],
    'onBeforeOpen': events.beforeOpen,
    'onOpened': events.opened,
    'onBeforeClose': events.beforeClose,
    'onClosed': events.closed,
    'onClickOutside': events.clickOutside,
    'onUpdate:modelValue': events.change,
  } as Record<string, any>
}
