import type { PropType } from 'vue'
import { defineComponent, h, vShow, withDirectives } from 'vue'
import { vVisible } from '~/composables/vVisible'

/**
 * A div hidden by exactly one directive, so the `<Transition>` around it starts each enter and leave once.
 * `keepLayout` hides with `visibility` instead of `display`, for `displayDirective: 'visible'`.
 */
export const VfmLayer = defineComponent({
  name: 'VfmLayer',
  inheritAttrs: false,
  props: {
    shown: { type: Boolean, required: true },
    keepLayout: { type: Boolean, default: false },
    setElement: { type: Function as PropType<(el: unknown) => void>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => withDirectives(
      h('div', { ...attrs, ref: props.setElement }, slots.default?.()),
      [[props.keepLayout ? vVisible : vShow, props.shown]],
    )
  },
})
