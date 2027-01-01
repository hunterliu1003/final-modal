```tsx
<Dialog.Content onEscapeKeyDown={event => open() && event.preventDefault()}>
  <button type="button" onClick={() => setOpen(true)}>Delete</button>

  <FinalModal open={open()} onOpenChange={setOpen} appendTo={false}>
    …
  </FinalModal>
</Dialog.Content>
```
