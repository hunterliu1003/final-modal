```tsx
<FinalModal open={open} onOpenChange={setOpen} focusTrap={{ initialFocus: '#keep' }}>
  <h2>Delete the collection?</h2>
  <button id="keep" onClick={() => setOpen(false)}>Keep it</button>
  <button onClick={remove}>Delete</button>
</FinalModal>
```
