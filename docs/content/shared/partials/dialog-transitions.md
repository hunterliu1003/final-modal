Animate the dialog and its `::backdrop` with CSS. `$[opened]` and `$[closed]` wait for it:

```css
dialog {
  opacity: 1;
  transition: opacity 0.3s, overlay 0.3s allow-discrete, display 0.3s allow-discrete;
}

dialog:not([open]) {
  opacity: 0;
}

@starting-style {
  dialog[open] {
    opacity: 0;
  }
}
```

Only browsers based on Chromium keep a dialog on screen while it leaves. In the others it is gone at once.
