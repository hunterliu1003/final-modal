```tsx
<FinalModal open={open()} onOpenChange={setOpen} focusTrap={{ initialFocus: '#keep' }} aria-labelledby="delete">
  <h2 id="delete">Delete the collection?</h2>
  <button id="keep" onClick={() => setOpen(false)}>Keep it</button>
  <button onClick={remove}>Delete</button>
</FinalModal>
```
