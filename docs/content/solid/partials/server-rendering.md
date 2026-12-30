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
      <a href="?filters=on">Filters</a>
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

The [artwork page](/use-cases/artwork-page) is a whole app whose modal has a route of its own, and also goes back instead of forward when the list came before.
