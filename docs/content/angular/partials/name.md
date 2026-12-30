```html
<final-modal [(open)]="open" aria-labelledby="hours">
  <h2 id="hours">Opening hours</h2>
</final-modal>
```

An id has to be there once on the page. A component that is on it more than once takes its id from an input, or uses `[aria-label]`.
