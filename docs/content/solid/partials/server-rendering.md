## Where to declare it

The server sends an open modal where you declare it, and it moves to the end of the body once the page has hydrated. What somebody has typed, the focus and the scroll come along. A `<p>`, a `<tr>` and a `<select>` cannot hold one: the browser takes it out while it reads the HTML. Declare the modal outside of them.

## What still loads

The part of the page around an open modal waits for its content, and so it does for that of a closed `<FinalDialog>`. Put a `<Loading>` around what loads in there, and the server sends the rest at once:

```tsx
<FinalModal open={open()} onOpenChange={setOpen} aria-labelledby="news">
  <h2 id="news">News</h2>
  <Loading fallback={<p>Loading</p>}>
    <News />
  </Loading>
</FinalModal>
```

## When the address opens it

Take `open` from the router, and let `onOpenChange` navigate. The modal is then in the HTML of its own address, and the back button closes it:

```tsx
import { FinalModal } from '@final-modal/solid'
import { useSearchParams } from '@solidjs/router'

export function Filters() {
  const [search, setSearch] = useSearchParams<{ filters?: string }>()
  return (
    <>
      <a href="?filters=on" noscroll>Filters</a>
      <FinalModal
        open={!!search.filters}
        onOpenChange={() => setSearch({ filters: undefined })}
        aria-label="Filters"
      >
        <label>
          <input type="checkbox" />
          {' On display'}
        </label>
      </FinalModal>
    </>
  )
}
```

Without `noscroll`, the router scrolls the page behind the modal to its top.

For a route of its own, render the modal in the layout that has the list, and let the page below only say what goes into the head. A page is gone as soon as the address changes, and the modal would leave empty. The links of the list need `noscroll` as well:

```tsx
import { FinalModal } from '@final-modal/solid'
import { useNavigate, useParams } from '@solidjs/router'
import { createMemo, createSignal, flush } from 'solid-js'
import { Work } from './Work'

export function WorkModal() {
  const params = useParams<{ slug?: string }>()
  const navigate = useNavigate()

  // It follows the address. Told to close, it leaves at once.
  const [open, setOpen] = createSignal(() => params.slug !== undefined)
  // The list has no slug any more, but the modal still has to leave with its work.
  const shown = createMemo<string | undefined>(last => params.slug ?? last)

  return (
    <FinalModal
      open={open()}
      onOpenChange={() => {
        setOpen(false)
        // Or it would wait until the page of the list has loaded.
        flush()
        navigate('/works', { scroll: false })
      }}
    >
      <Work slug={shown()!} />
    </FinalModal>
  )
}
```

The [artwork page](/use-cases/artwork-page) is a whole app that does this, and also goes back instead of forward when the list came before. Its list never leaves the page, so the router has `scrollRestoration: false`: the browser brings back the place by itself.
