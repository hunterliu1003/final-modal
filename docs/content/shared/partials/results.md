| Result | When |
| --- | --- |
| `'opened'`, `'closed'` | The transition has finished. |
| `'already-opened'`, `'already-closed'` | There was nothing to do. |
| `'stopped'` | `$[beforeOpen]` or `$[beforeClose]` stopped it. |
| `'toggled-again'` | It was closed while it opened, or opened while it closed. |
| `'destroyed'` | It was taken away before it got there. |
<!-- except web -->
| `'skipped-on-server'` | For `$[open]` only: a server does not open this modal, and the browser does. |
<!-- /except -->
<!-- only web -->
| `'skipped-on-server'` | For `open()` of `createModal()` only: a server has no page to open it in. |
<!-- /only -->

A second `$[open]` while the modal opens settles together with the first one. A `close()` of `$[useModal]` in that time waits until the modal has opened, and then closes it. Closed by its id<!-- only angular web -->, by the `close()` of `<final-modal>`<!-- /only --> or by its own state, a modal turns around at once, and the opening settles with `'toggled-again'`.
