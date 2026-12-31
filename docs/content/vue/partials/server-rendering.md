## On a server of your own

Nuxt does all of this for you. On a server of your own, `renderToString()` hands you what Vue teleports, and with it the open modals. Put that at the beginning of the body:

```ts
import type { SSRContext } from 'vue/server-renderer'
import { renderToString } from 'vue/server-renderer'

const context: SSRContext = {}
const html = await renderToString(app, context)

const body = `<body>${context.teleports?.body ?? ''}<div id="app">${html}</div></body>`
```

The context also counts the open modals. Make a new one for each render, also when you render a page a second time and send only that.

A server that makes a `window` of its own looks like a browser. Say what it is by calling `markServer()` of `@final-modal/vue` once, before it renders.
