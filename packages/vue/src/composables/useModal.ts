import type { Component } from 'vue'
import type { Template, TemplateAttrs, UseTemplate } from 'vue-use-template'
import type { ResolvedTemplate } from '../components/UseModal'
import type { VfmInternal } from '../plugin'
import type { ModalAttrName, UseModalOptions, UseModalReturnType, Vfm } from '../types'
import { createModalHandle } from '@final-modal/core'
import { computed, getCurrentInstance, hasInjectionContext, inject, nextTick, onMounted, onUnmounted, shallowRef, ssrContextKey, toValue, unref, warn } from 'vue'
import { createUseTemplate, isBrowser } from 'vue-use-template'
import { UseModal } from '../components/UseModal'
import VueFinalModal from '../components/VueFinalModal.vue'
import { vfmSymbol } from '../injectionSymbols'
import { missingVfmError, resolveVfm } from '../plugin'
import { useCoreState } from './useCore'

/**
 * Create a dynamic modal.
 */
export function useModal<T extends Component = typeof VueFinalModal, K extends ModalAttrName<T> = never>(options: UseModalOptions<T, K>): UseModalReturnType {
  /** Only an injected vfm is captured: outside setup the plugin may not be installed yet, so it is resolved when the modal opens. */
  const injectedVfm = hasInjectionContext() ? inject(vfmSymbol, undefined) : undefined
  return useModalImpl(options as UseModalOptions<T>, () => injectedVfm ?? resolveVfm())
}

export function useModalImpl<T extends Component>(options: UseModalOptions<T>, findVfm: () => Vfm | undefined): UseModalReturnType {
  /** A modal created outside a component may outlive the request, and its open state with it: the server never renders it. */
  const ssr = !!getCurrentInstance()
  let shown: ReturnType<UseTemplate> | undefined
  let shownIn: Vfm | undefined

  /** Memoized so a re-render of the container hands `UseModal` the same props: a fresh template object would re-render every open modal. */
  const template = computed(() => ({
    component: (options.component || VueFinalModal) as Component,
    attrs: {
      ...(options.keepAlive ? { displayDirective: 'show' } : {}),
      ...toValue(options.attrs),
    },
    props: options.props,
    emits: options.emits,
    slots: unrefSlots(options.slots),
  }) as ResolvedTemplate)

  const modalTemplate = {
    component: UseModal,
    attrs: () => ({ modelValue: shouldOpen.value, template: template.value, ...listeners }),
  }

  function show(vfm: Vfm): boolean {
    if (!shown || shownIn !== vfm) {
      shown?.hide()
      shown = createUseTemplate((vfm as VfmInternal)._templates)(modalTemplate, { hideOnUnmounted: false, ssr })
      shownIn = vfm
    }
    if (shown.ignored) {
      /** Checked before show(), whose own warning names useTemplate(), which vfm users never call. */
      warn('[Vue Final Modal]: a modal created or opened outside a component is skipped on the server. Call useModal() and open() while a component sets up to render it on the server.')
      return false
    }
    shown.show()
    return true
  }

  const handle = createModalHandle({
    keepAlive: () => options.keepAlive,
    server: hasInjectionContext() && inject(ssrContextKey, null) !== null,
    attach() {
      const vfm = findVfm()
      return vfm ? show(vfm) : attachLater()
    },
    /** The next one starts anew, also when it opens before Vue has rendered this one away. */
    detach() {
      shown?.hide()
      shown = undefined
    },
  })
  const state = useCoreState(handle)
  const { report } = handle
  /** The page that a server sent has to be rendered as it is first, and a modal that starts open has opened there. */
  const hydrating = shallowRef(!!getCurrentInstance()?.vnode.el)

  /** The modal learns by a render what to do: closed and opened again before the next one, it would never hear of it. */
  const shouldOpen = shallowRef(false)
  let closing = false
  function follow() {
    const { open } = handle.get()
    if (closing)
      return
    closing = shouldOpen.value && !open
    shouldOpen.value = open
    if (closing) {
      void nextTick(() => {
        closing = false
        follow()
      })
    }
  }
  handle.subscribe(follow)

  /** Defined once, so a re-render of the container hands every other open modal the same listeners and skips it. */
  const listeners = {
    'onUpdate:modelValue': (open: boolean) => {
      /** A close was stopped: the modal still holds the `false` that it was given, and would not hear of the next close. */
      shouldOpen.value ||= open
      report.openChange(open)
    },
    'onOpened': report.opened,
    'onClosed': report.closed,
    'onStopped': report.stopped,
    'onStatus': report.statusChange,
  }

  async function attachLater() {
    await nextTick()
    const vfm = findVfm()
    if (vfm)
      return show(vfm)
    if (isBrowser())
      throw missingVfmError()
    /** Concurrent requests share every module-level variable, so the server never guesses which request's vfm to use. */
    warn('[Vue Final Modal]: open() is ignored on the server because the modal was created outside a component and opened outside any app context. Call useModal() in setup() to open it during a server render.')
    return false
  }

  if (options.defaultModelValue)
    handle.start()

  if (getCurrentInstance()) {
    onMounted(() => {
      hydrating.value = false
    })
    onUnmounted(() => {
      if (!options.keepAlive)
        handle.destroy()
    })
  }

  return {
    open: handle.open,
    close: handle.close,
    destroy: handle.destroy,
    status: computed(() => hydrating.value && state.value.open ? 'opened' : state.value.status),
  }
}

/**
 * A type helper for a component with attrs inside the `slots` option of `useModal()`.
 */
export function useModalSlot<T extends Component, K extends keyof TemplateAttrs<T> = never>(template: Template<T, K>): Template<T, K> {
  return template
}

/** vue-use-template unwraps the refs given for attrs; a slot given as a ref is unwrapped here. */
function unrefSlots(slots: UseModalOptions<Component>['slots']) {
  if (!slots)
    return undefined
  return Object.fromEntries(Object.entries(slots).map(([name, slot]) => [name, unref(slot)]))
}
