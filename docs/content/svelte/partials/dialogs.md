```svelte
<Dialog.Content escapeKeydownBehavior={open ? 'ignore' : 'close'}>
  <button type="button" onclick={() => open = true}>Delete</button>

  <FinalModal bind:open appendTo={false}>
    …
  </FinalModal>
</Dialog.Content>
```
