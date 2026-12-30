```html
<final-modal
  [(open)]="open"
  [focusTrap]="{ initialFocus: '#keep' }"
  aria-labelledby="delete"
>
  <h2 id="delete">Delete the collection?</h2>
  <button id="keep" (click)="open.set(false)">Keep it</button>
  <button (click)="remove()">Delete</button>
</final-modal>
```
