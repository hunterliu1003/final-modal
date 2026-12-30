<script lang="ts">
  import type { AppModalEntry } from './modals.js'
  import { untrack } from 'svelte'
  import { setRenderedEntry } from './modals.js'

  const { entry }: { entry: AppModalEntry } = $props()

  const { content } = untrack(() => entry)
  setRenderedEntry({ entry: untrack(() => entry) })

  /** Answers for `open` without a look at the props: otherwise, each of their changes would reset the one that the component has for itself. */
  function withoutOpen(props: () => object) {
    return new Proxy({}, {
      has: (_, key) => key !== 'open' && key in props(),
      get: (_, key) => Reflect.get(props(), key),
      ownKeys: () => Reflect.ownKeys(props()).filter(key => key !== 'open'),
      getOwnPropertyDescriptor(_, key) {
        const descriptor = Reflect.getOwnPropertyDescriptor(props(), key)
        return descriptor && { ...descriptor, configurable: true }
      },
    })
  }

  const given = withoutOpen(content.props)
  const opened = withoutOpen(content.opened)
</script>

<content.component {...given} {...opened} />
