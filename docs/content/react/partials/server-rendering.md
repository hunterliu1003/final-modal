## Where to declare it

The server sends an open modal where you declare it, and from its next opening on it is at the end of the body. A `<p>`, a `<tr>` and a `<select>` cannot hold one: the browser takes it out while it reads the HTML, and React then says that the two do not match. Declare the modal outside of them.

## With server components

Everything in `@final-modal/react` is for the client, and a server component can use it all the same: it renders `<FinalModal>` and passes children that stay on the server. It cannot pass a function, so a button in there that closes the modal is a client component with [`useModalContext()`](/api/hooks/use-modal-context).

## When the address opens it

Take `open` from the router, and keep in state which one was told to close. The modal then leaves at once, and pressing `Esc` twice does not navigate twice:

```tsx
'use client'

import { FinalModal } from '@final-modal/react'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Work } from './Work'

export function WorkModal() {
  const router = useRouter()
  const { slug } = useParams<{ slug?: string }>()

  // The list has no slug any more, but the modal still has to leave with its work.
  const [shown, setShown] = useState(slug)
  const [closing, setClosing] = useState<string>()
  if (slug && slug !== shown)
    setShown(slug)
  if (!slug && closing)
    setClosing(undefined)

  return (
    <FinalModal
      open={slug !== undefined && slug !== closing}
      onOpenChange={() => {
        setClosing(slug)
        router.push('/', { scroll: false })
      }}
    >
      {shown && <Work slug={shown} />}
    </FinalModal>
  )
}
```

In Next.js, render it in the layout that has the list, and let the page below return `null`. A page is gone as soon as the address changes, and the modal would leave empty. The [artwork page](/use-cases/artwork-page) is a whole app that does this, and also goes back instead of forward when the list came before.
