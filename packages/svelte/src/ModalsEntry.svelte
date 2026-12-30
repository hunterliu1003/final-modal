<script lang="ts">
  import type { AppModalEntry } from './modals.js'
  import { untrack } from 'svelte'
  import { setRenderedEntry } from './modals.js'

  const { entry }: { entry: AppModalEntry } = $props()

  const { content } = untrack(() => entry)
  setRenderedEntry({ entry: untrack(() => entry) })

  /**
   * Answers for `open` without a look at the props: otherwise, each of their changes would reset the one that the component has for itself.
   * The others answer each for itself, as in the markup: a function or the next `open()` gives all of them anew, and what the component has made of the same value stays.
   */
  function withoutOpen(get: () => object) {
    const props = $derived(get())
    /** A text, since each new array would be a change. */
    const names = $derived(Reflect.ownKeys(props).map(String).join())
    const values = new Map(untrack(() => Reflect.ownKeys(props)).map((key) => {
      const value = $derived(Reflect.get(props, key))
      return [key, () => value]
    }))
    return new Proxy({}, {
      has(_, key) {
        if (key === 'open')
          return false
        void names
        return untrack(() => key in props)
      },
      get: (_, key) => values.has(key) ? values.get(key)!() : Reflect.get(props, key),
      ownKeys: () => Reflect.ownKeys(props).filter(key => key !== 'open'),
      getOwnPropertyDescriptor(_, key) {
        const descriptor = Reflect.getOwnPropertyDescriptor(props, key)
        return descriptor && { ...descriptor, configurable: true }
      },
    })
  }

  const given = withoutOpen(content.props)
  const opened = withoutOpen(content.opened)
</script>

<content.component {...given} {...opened} />
