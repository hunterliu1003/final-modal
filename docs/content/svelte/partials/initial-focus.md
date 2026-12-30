```svelte
<FinalModal bind:open focusTrap={{ initialFocus: '#keep' }} aria-labelledby="delete">
  <h2 id="delete">Delete the collection?</h2>
  <button id="keep" onclick={() => open = false}>Keep it</button>
  <button onclick={remove}>Delete</button>
</FinalModal>
```
