## Where to declare it

The server sends an open modal where you declare it, and from its next opening on it is at the end of the body. A `<p>`, a `<tr>` and a `<select>` cannot hold one: the browser takes it out while it reads the HTML, and React then says that the two do not match. Declare the modal outside of them.

## With server components

Everything in `@final-modal/react` is for the client, and a server component can use it all the same: it renders `<FinalModal>` and passes children that stay on the server. It cannot pass a function, so a button in there that closes the modal is a client component with [`useModalContext()`](/api/hooks/use-modal-context).

## When the address opens it

`open` can come from the router, and `onOpenChange` then navigates. That takes a moment, in which somebody may press `Esc` once more. Leave that out, or it goes back twice:

```tsx
const [leaving, startTransition] = useTransition()

<FinalModal
  open={id !== undefined}
  onOpenChange={() => {
    if (!leaving)
      startTransition(() => router.back())
  }}
>
```
