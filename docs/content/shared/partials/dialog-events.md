## Events

`$[beforeOpen]`, `$[opened]`, `$[beforeClose]` and `$[closed]` are the ones of `$[modal]`. Some ways to close a dialog belong to the browser:

- `Esc` asks `$[beforeClose]`. When that stops it, the browser lets the page keep the dialog open only after somebody has used the page, and not for a second `Esc` in a row.
- A form with `method="dialog"` closes the dialog without asking. Read its `returnValue` in the native `close` event.
