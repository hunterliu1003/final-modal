## Where to declare it

The server sends an open modal where you declare it, and from its next opening on it is at the end of the body. A `<p>`, a `<tr>` and a `<select>` cannot hold one: the browser takes it out while it reads the HTML, and React then says that the two do not match. Declare the modal outside of them.

## With server components

Everything in `@final-modal/react` is for the client, and a server component can use it all the same: it renders `<FinalModal>` and passes children that stay on the server. It cannot pass a function, so a button in there that closes the modal is a client component with [`useModalContext()`](/api/hooks/use-modal-context).

## When the address opens it

Take `open` from the router, and navigate in a transition. While the transition is pending, the modal already leaves, and a second `Esc` does not navigate again:

```tsx
'use client'

import { FinalModal } from '@final-modal/react'
import { useParams, useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Work } from './Work'

export function WorkModal() {
  const router = useRouter()
  const { slug } = useParams<{ slug?: string }>()

  // The list has no slug any more, but the modal still has to leave with its work.
  const [shown, setShown] = useState(slug)
  if (slug && slug !== shown)
    setShown(slug)

  // Told to close, the modal does not wait for the list from the server.
  const [isLeaving, startLeaving] = useTransition()

  return (
    <FinalModal
      open={slug !== undefined && !isLeaving}
      onOpenChange={() => startLeaving(() => router.push('/', { scroll: false }))}
    >
      {shown && <Work slug={shown} />}
    </FinalModal>
  )
}
```

In Next.js, render it in the layout that has the list, and let the page below return `null`. A page is gone as soon as the address changes, and the modal would leave empty. The [artwork page](/use-cases/artwork-page) is a whole app that does this, and also goes back instead of forward when the list came before.
